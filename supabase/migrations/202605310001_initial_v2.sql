create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  timezone text not null default 'America/Sao_Paulo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  task_date date not null,
  has_time boolean not null default false,
  start_time time,
  end_time time,
  category_id uuid references public.categories(id) on delete set null,
  priority text not null constraint tasks_priority_check check (priority in ('low', 'normal', 'high')),
  notes text,
  completed boolean not null default false,
  completed_at timestamptz,
  recurrence_type text not null default 'none' constraint tasks_recurrence_check check (recurrence_type in ('none', 'daily', 'weekly', 'custom_weekdays')),
  recurrence_weekdays integer[],
  recurrence_group_id uuid,
  reminder_enabled boolean not null default false,
  reminder_minutes_before integer constraint tasks_reminder_minutes_check check (reminder_minutes_before is null or reminder_minutes_before >= 0),
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint tasks_time_check check (not has_time or (start_time is not null and end_time is not null and end_time > start_time))
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, endpoint)
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  notification_type text not null,
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  status text not null,
  error_message text,
  created_at timestamptz not null default now(),
  unique(task_id, notification_type, scheduled_for)
);

create table public.sync_metadata (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  app_settings jsonb not null default '{}'::jsonb,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, device_id)
);

create index tasks_user_date_idx on public.tasks(user_id, task_date);
create index tasks_reminders_idx on public.tasks(reminder_enabled, task_date) where deleted_at is null and completed = false;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger push_subscriptions_updated_at before update on public.push_subscriptions for each row execute function public.set_updated_at();
create trigger sync_metadata_updated_at before update on public.sync_metadata for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', 'Usuário'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_logs enable row level security;
alter table public.sync_metadata enable row level security;

create policy profiles_owner_all on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy categories_owner_all on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy tasks_owner_all on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy subscriptions_owner_all on public.push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy metadata_owner_all on public.sync_metadata for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- notification_logs intentionally has no client policy. Only the Edge Function service role can access it.

alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.categories;
