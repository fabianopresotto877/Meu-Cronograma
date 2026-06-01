import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY")!;
const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY")!;
const vapidSubject = Deno.env.get("VAPID_SUBJECT")!;
webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
const supabase = createClient(supabaseUrl, serviceRole);

Deno.serve(async () => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 86400000).toISOString().slice(0, 10);
  const { data: tasks, error } = await supabase.from("tasks").select("*").gte("task_date", yesterday).lte("task_date", tomorrow).eq("reminder_enabled", true).eq("completed", false).is("deleted_at", null).not("start_time", "is", null);
  if (error) return Response.json({ ok: false, error: "Falha ao consultar tarefas." }, { status: 500 });
  const userIds = [...new Set((tasks ?? []).map((task) => task.user_id))];
  const { data: profiles } = await supabase.from("profiles").select("id,timezone").in("id", userIds);
  const timezones = new Map((profiles ?? []).map((profile) => [profile.id, profile.timezone]));
  let sent = 0, failed = 0;
  for (const task of tasks ?? []) {
    const start = zonedTimeToUtc(task.task_date, task.start_time, timezones.get(task.user_id) ?? "America/Sao_Paulo");
    const scheduledFor = new Date(start.getTime() - (task.reminder_minutes_before ?? 0) * 60000);
    if (now.getTime() < scheduledFor.getTime() || now.getTime() - scheduledFor.getTime() > 90000) continue;
    const log = { user_id: task.user_id, task_id: task.id, notification_type: "task_reminder", scheduled_for: scheduledFor.toISOString(), status: "processing" };
    const { error: logError } = await supabase.from("notification_logs").insert(log);
    if (logError?.code === "23505") continue;
    const { data: subscriptions } = await supabase.from("push_subscriptions").select("*").eq("user_id", task.user_id);
    let delivered = false;
    for (const subscription of subscriptions ?? []) {
      try {
        await webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, JSON.stringify({ title: task.title, body: `Esta atividade começa às ${task.start_time.slice(0, 5)}.`, taskId: task.id, url: `/?task=${task.id}&date=${task.task_date}`, scheduledFor: scheduledFor.toISOString() }));
        delivered = true; sent += 1;
      } catch (pushError) {
        failed += 1;
        if ((pushError as { statusCode?: number }).statusCode === 404 || (pushError as { statusCode?: number }).statusCode === 410) await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
      }
    }
    await supabase.from("notification_logs").update({ status: delivered ? "sent" : "failed", sent_at: delivered ? new Date().toISOString() : null, error_message: delivered ? null : "Nenhuma subscription recebeu a mensagem." }).eq("task_id", task.id).eq("scheduled_for", scheduledFor.toISOString());
    if (delivered) await supabase.from("tasks").update({ reminder_sent_at: new Date().toISOString() }).eq("id", task.id);
  }
  return Response.json({ ok: true, sent, failed });
});

function zonedTimeToUtc(date: string, time: string, timezone: string): Date {
  const target = new Date(`${date}T${time}Z`);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(target);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const represented = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute), Number(values.second));
  return new Date(target.getTime() - (represented - target.getTime()));
}
