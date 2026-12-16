-- Run this in your Supabase SQL Editor to create the public.leads table
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  company_name text not null,
  industry text not null,
  summary text not null,
  fit_score integer not null check (fit_score between 1 and 10),
  subject_line text not null,
  cold_email text not null,
  stage text not null default 'New Lead' check (stage in ('New Lead', 'Email Sent', 'Replied', 'Meeting Booked')),
  created_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
