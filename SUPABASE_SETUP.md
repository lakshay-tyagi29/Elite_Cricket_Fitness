# Elite Cricket Fitness Cloud Setup

This tracker approval workflow now expects:

- Supabase Auth for athlete accounts
- Supabase Storage bucket for workout videos
- Supabase tables for plans and submissions
- Vercel serverless environment variables for email review delivery

## 1. Frontend config

Edit [supabase-config.js](C:/Users/laksh/Documents/Codex/2026-04-24/create-a-high-level-modern-multi-3/supabase-config.js) and set:

```js
window.ELITE_SUPABASE_URL = "https://YOUR_PROJECT.supabase.co";
window.ELITE_SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
window.ELITE_LEADER_EMAIL = "elitecrickfitness07@gmail.com";
```

## 2. Supabase SQL

Run this in the Supabase SQL editor:

```sql
create table if not exists public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null,
  level text not null,
  age integer not null,
  time_minutes integer not null,
  time_label text not null,
  summary text not null,
  focus jsonb not null,
  generated_at timestamptz not null default now()
);

create table if not exists public.workout_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  athlete_email text,
  leader_email text,
  role text,
  tracker_date date not null,
  plan_signature text not null,
  task_index integer not null,
  task_category text not null,
  task_label text not null,
  status text not null default 'pending',
  video_path text not null,
  original_filename text,
  review_token text not null unique,
  review_notes text,
  total_tasks_snapshot integer not null default 0,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists workout_submissions_unique_task
  on public.workout_submissions (user_id, tracker_date, plan_signature, task_index);

alter table public.user_plans enable row level security;
alter table public.workout_submissions enable row level security;

drop policy if exists "Users manage own plans" on public.user_plans;
create policy "Users manage own plans"
  on public.user_plans
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own submissions" on public.workout_submissions;
create policy "Users manage own submissions"
  on public.workout_submissions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

## 3. Storage bucket

Create a private bucket named `workout-proofs`.

Then create storage policies so authenticated users can upload and read only their own files:

```sql
drop policy if exists "Authenticated users upload own proofs" on storage.objects;
create policy "Authenticated users upload own proofs"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'workout-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated users view own proofs" on storage.objects;
create policy "Authenticated users view own proofs"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'workout-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
```

## 4. Vercel environment variables

Add these in Vercel:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GMAIL_USER`
- `GMAIL_APP_PASSWORD`
- `APP_BASE_URL`

Recommended values:

- `GMAIL_USER=elitecrickfitness07@gmail.com`
- `APP_BASE_URL=https://your-vercel-domain.vercel.app`

For Gmail, use an App Password. Nodemailer documents that Gmail app passwords require 2-Step Verification and are fine for lightweight sending, but not ideal for heavy production workloads.

## 5. Important product behavior

- Users can no longer complete tracker items with a checkbox.
- Each task must be submitted with a video proof upload.
- Progress is calculated from `approved` tasks only.
- The leader email receives a review link.
- The review page lets the leader choose `Approve` or `Do Again`.
- The tracker, home readiness, and analytics update from the stored approval status.
