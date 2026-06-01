import { getSupabaseClient } from "@/lib/supabase/client";

function decodeBase64(value: string): ArrayBuffer {
  const normalized = `${value}${"=".repeat((4 - (value.length % 4)) % 4)}`.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized), (character) => character.charCodeAt(0)).buffer;
}

export function notificationSupport(): { supported: boolean; reason?: string } {
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { supported: false, reason: "Este dispositivo não oferece suporte às notificações do aplicativo." };
  }
  if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
    return { supported: false, reason: "Configure a chave pública VAPID para ativar notificações." };
  }
  return { supported: true };
}

export async function enablePushNotifications(userId: string): Promise<void> {
  const support = notificationSupport();
  if (!support.supported) throw new Error(support.reason);
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("As notificações não foram autorizadas neste navegador.");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeBase64(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
  });
  const json = subscription.toJSON();
  const { error } = await getSupabaseClient()!.from("push_subscriptions").upsert({
    id: crypto.randomUUID(),
    user_id: userId,
    endpoint: subscription.endpoint,
    p256dh: json.keys?.p256dh,
    auth: json.keys?.auth,
    user_agent: navigator.userAgent,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,endpoint" });
  if (error) throw error;
}

export async function disablePushNotifications(userId: string): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  const { error } = await getSupabaseClient()!.from("push_subscriptions").delete().eq("user_id", userId).eq("endpoint", subscription.endpoint);
  if (error) throw error;
  await subscription.unsubscribe();
}
