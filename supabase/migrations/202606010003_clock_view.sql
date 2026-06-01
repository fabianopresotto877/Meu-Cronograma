alter table public.categories
  add column if not exists icon text,
  add column if not exists display_order integer not null default 0;

alter table public.tasks drop constraint if exists tasks_time_check;

-- Horários iguais reservam 24 horas. Quando o fim é menor que o início,
-- a interface interpreta que a atividade termina no dia seguinte.
alter table public.tasks
  add constraint tasks_time_check
  check (not has_time or (start_time is not null and end_time is not null));
