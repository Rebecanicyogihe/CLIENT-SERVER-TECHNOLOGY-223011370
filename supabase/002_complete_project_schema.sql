-- Complete Staff Attendance and Timesheet System schema

create table if not exists public.departments (
  id bigint generated always as identity primary key,
  name text not null unique,
  description text not null default '',
  is_active boolean not null default true
);

alter table public.employees add column if not exists employee_id text unique;
alter table public.employees add column if not exists phone text not null default '';
alter table public.employees add column if not exists position text not null default 'Staff';
alter table public.employees add column if not exists employment_date date;
alter table public.employees add column if not exists profile_image text not null default '';

create table if not exists public.leave_requests (
  id bigint generated always as identity primary key,
  employee_id bigint not null references public.employees(id) on delete cascade,
  leave_type text not null check (leave_type in ('annual','sick','personal','maternity','unpaid')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  hr_response text not null default '',
  reviewed_by bigint references public.employees(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint leave_end_after_start check (end_date >= start_date)
);

create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  employee_id bigint not null references public.employees(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  link text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  id smallint generated always as identity primary key,
  organization_name text not null default 'Staff Attendance and Timesheet System',
  organization_email text not null default '',
  organization_phone text not null default '',
  standard_work_hours numeric(4,2) not null default 8,
  overtime_threshold numeric(4,2) not null default 8,
  attendance_start_time time,
  attendance_end_time time,
  notifications_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id bigint references public.employees(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id bigint,
  description text not null,
  ip_address inet,
  created_at timestamptz not null default now()
);

alter table public.departments enable row level security;
alter table public.leave_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy "hr_departments" on public.departments for all
using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');

create policy "leave_self" on public.leave_requests for all
using (employee_id in (select id from public.employees where supabase_user_id = auth.uid()))
with check (employee_id in (select id from public.employees where supabase_user_id = auth.uid()));

create policy "hr_leave" on public.leave_requests for all
using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');

create policy "notification_self" on public.notifications for all
using (employee_id in (select id from public.employees where supabase_user_id = auth.uid()))
with check (employee_id in (select id from public.employees where supabase_user_id = auth.uid()));

create policy "settings_hr" on public.system_settings for all
using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');

create policy "audit_hr" on public.audit_logs for all
using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');
