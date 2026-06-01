create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema extensions;
create extension if not exists supabase_vault with schema vault;

-- Execute once in the SQL editor after replacing values:
-- select vault.create_secret('https://PROJECT_REF.supabase.co', 'project_url');
-- select vault.create_secret('YOUR_PUBLISHABLE_OR_ANON_KEY', 'project_publishable_key');

create or replace function public.schedule_task_reminders() returns bigint language plpgsql security definer set search_path = public, extensions, vault as $$
declare job_id bigint;
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'send-task-reminders-every-minute';
  select cron.schedule(
    'send-task-reminders-every-minute',
    '* * * * *',
    $schedule$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-task-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'project_publishable_key')
      ),
      body := '{"source":"cron"}'::jsonb
    );
    $schedule$
  ) into job_id;
  return job_id;
end $$;

-- After creating both Vault secrets, execute:
-- select public.schedule_task_reminders();
