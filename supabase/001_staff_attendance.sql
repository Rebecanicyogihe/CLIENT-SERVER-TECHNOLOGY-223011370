-- Staff Attendance and Timesheet System
-- Run in Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.employees (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null unique,
  role text not null default 'employee' check (role in ('employee', 'HR')),
  supabase_user_id uuid unique,
  department text not null default 'General',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.punches (
  id bigint generated always as identity primary key,
  employee_id bigint not null references public.employees(id) on delete cascade,
  clock_in timestamptz not null,
  clock_out timestamptz,
  hours_worked numeric(6,2),
  is_overtime boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  constraint punches_clock_out_after_clock_in check (
    clock_out is null or clock_out >= clock_in
  )
);

create index if not exists punches_employee_clock_in_idx
  on public.punches (employee_id, clock_in desc);

create unique index if not exists punches_one_open_shift_idx
  on public.punches (employee_id)
  where clock_out is null;

alter table public.employees enable row level security;
alter table public.punches enable row level security;

-- Employee profile: employees may read/update only their own row.
create policy "employees_read_self" on public.employees
  for select using (supabase_user_id = auth.uid());

create policy "employees_update_self" on public.employees
  for update using (supabase_user_id = auth.uid())
  with check (supabase_user_id = auth.uid());

-- HR may manage all employee records.
create policy "hr_manage_employees" on public.employees
  for all using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');

-- Employees may see only their punches; HR may see and manage every punch.
create policy "punches_read_own" on public.punches
  for select using (
    employee_id in (
      select id from public.employees where supabase_user_id = auth.uid()
    )
  );

create policy "punches_manage_own" on public.punches
  for insert, update, delete using (
    employee_id in (
      select id from public.employees where supabase_user_id = auth.uid()
    )
  ) with check (
    employee_id in (
      select id from public.employees where supabase_user_id = auth.uid()
    )
  );

create policy "hr_manage_punches" on public.punches
  for all using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'HR');

insert into public.employees (name, email, role, department)
values
  ('Amina Nakitto', 'amina@staff.local', 'employee', 'Operations'),
  ('Brian Otieno', 'brian@staff.local', 'employee', 'Finance'),
  ('Carla Mbabazi', 'carla@staff.local', 'employee', 'Sales'),
  ('David Kato', 'david@staff.local', 'employee', 'IT'),
  ('Esther Namusoke', 'esther@staff.local', 'HR', 'People'),
  ('Felix Okello', 'felix@staff.local', 'employee', 'Operations'),
  ('Grace Auma', 'grace@staff.local', 'employee', 'Support'),
  ('Henry Mukiibi', 'henry@staff.local', 'employee', 'Finance'),
  ('Irene Nakyobe', 'irene@staff.local', 'employee', 'Marketing'),
  ('Joel Ssebunya', 'joel@staff.local', 'employee', 'IT')
except
select name, email, role, department from public.employees;
