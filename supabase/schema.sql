-- Senior Java Prep — Supabase schema (T30)
-- Run once in Supabase → SQL Editor. Safe to re-run (idempotent).
--
-- Security model
--   * Browser uses the anon key + the user's session JWT; Row Level Security limits every row to its owner.
--   * Users may read/write ONLY their own progress (user_state) and read their own profile/usage.
--   * Role, AI quota and usage counters are written only by the server (service role key in Vercel env),
--     so a user cannot raise their own quota or make themselves admin.

-- ---------- profiles ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role        text not null default 'user' check (role in ('user', 'admin')),
  ai_daily_limit integer not null default 10 check (ai_daily_limit >= 0),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

-- users may change only their display name; role / quota are server-managed
drop policy if exists "profiles: update own name" on public.profiles;
create policy "profiles: update own name" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- create a profile row automatically on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- user_state: synced study progress (App.store.data) ----------
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_state_size check (pg_column_size(data) < 2000000)  -- ~2 MB per user
);

alter table public.user_state enable row level security;

drop policy if exists "user_state: own rows" on public.user_state;
create policy "user_state: own rows" on public.user_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- ai_usage: one row per user per day per kind (server-written) ----------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  kind    text not null check (kind in ('grade', 'review', 'run', 'interview')),
  count   integer not null default 0,
  primary key (user_id, day, kind)
);

alter table public.ai_usage enable row level security;

drop policy if exists "ai_usage: read own" on public.ai_usage;
create policy "ai_usage: read own" on public.ai_usage
  for select using (auth.uid() = user_id);
-- no insert/update policy: only the service role (server) writes usage

-- Atomically consume one unit of quota. Returns the new total for today, or -1 if the limit is reached.
-- Called by the server with the service role; not executable by browser roles.
create or replace function public.consume_ai_quota(p_user uuid, p_kind text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_limit integer;
  v_used  integer;
  v_day   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select ai_daily_limit into v_limit from profiles where id = p_user for update;
  if v_limit is null then return -1; end if;

  select coalesce(sum(count), 0) into v_used from ai_usage where user_id = p_user and day = v_day;
  if v_used >= v_limit then return -1; end if;

  insert into ai_usage (user_id, day, kind, count) values (p_user, v_day, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = ai_usage.count + 1;
  return v_used + 1;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, text) from public, anon, authenticated;

-- ---------- convenience view for the account page ----------
create or replace view public.my_ai_usage_today
with (security_invoker = true) as
  select u.kind, u.count
  from public.ai_usage u
  where u.user_id = auth.uid()
    and u.day = (now() at time zone 'Asia/Ho_Chi_Minh')::date;

grant select on public.my_ai_usage_today to authenticated;

-- ---------- news_items: public news fetched by cron (T156) ----------
create table if not exists public.news_items (
  id          bigint generated always as identity primary key,
  url         text unique not null,
  category    text not null,
  source      text not null,
  title       text not null,
  summary     text,
  published   timestamptz not null,
  fetched_at  timestamptz not null default now()
);

-- categories: keep in sync with api/_feeds.js CATEGORIES (drop + add so re-running upgrades an old table)
alter table public.news_items drop constraint if exists news_items_category_check;
alter table public.news_items add constraint news_items_category_check
  check (category in ('tech','hiring','company','devops','cloud'));

create index if not exists news_items_published_desc on public.news_items (published desc);

alter table public.news_items enable row level security;

drop policy if exists "news_items: public read" on public.news_items;
create policy "news_items: public read" on public.news_items
  for select using (true);
-- no insert/update/delete policy for anon/authenticated: only server (service role) writes

-- ---------- news_digest: daily curated digest ("Bản tin hôm nay"), written by the editor via
-- scripts/publish-digest.js with the secret key; see docs/NEWS-DIGEST.md ----------
create table if not exists public.news_digest (
  date          date primary key,
  items         jsonb not null check (jsonb_typeof(items) = 'array'),
  intro         text,
  published_at  timestamptz not null default now(),
  editor        text
);

alter table public.news_digest enable row level security;

drop policy if exists "news_digest: public read" on public.news_digest;
create policy "news_digest: public read" on public.news_digest
  for select using (true);
-- no insert/update/delete policy for anon/authenticated: only the secret (service role) key writes

-- ---------- job_digest: daily curated job postings ("Việc làm hôm nay", #/jobs), same shape as news_digest;
-- written with scripts/publish-digest.js (files under jobs/); see docs/JOBS-DIGEST.md ----------
create table if not exists public.job_digest (
  date          date primary key,
  items         jsonb not null check (jsonb_typeof(items) = 'array'),
  intro         text,
  published_at  timestamptz not null default now(),
  editor        text
);

alter table public.job_digest enable row level security;

drop policy if exists "job_digest: public read" on public.job_digest;
create policy "job_digest: public read" on public.job_digest
  for select using (true);
-- no insert/update/delete policy for anon/authenticated: only the secret (service role) key writes

-- =====================================================================================================
-- ---------- T3003: paid plans (payOS / VietQR) — see docs/PAYMENTS.md and docs/MONETIZE.md §3–4 ----------
-- Idempotent: safe to re-run. Prices and durations live in api/_lib.js (PRODUCTS); the server copies the
-- product's days / credits into the payments row when the order is created, so this SQL never trusts the client.
--
-- Plans
--   free : ai_daily_limit AI uses/day (default 3 for new sign-ups; per-user admin override), 2 interviews/week
--   pro  : plan_expires_at > now()  → greatest(ai_daily_limit, 40) AI uses/day, 30 interviews/calendar month
--   interview pack: +5 interview credits, valid 90 days from the last pack bought (used only after the plan's
--                   own interview allowance for the week/month is spent). Expiry is checked lazily, no cron.
-- Interviews no longer count toward the daily AI quota: one interview session = one unit of the interview
-- allowance (kind 'interview'), whatever its number of turns (capped by api/interview.js MAX_TURNS).
-- =====================================================================================================

alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists plan_expires_at timestamptz;
alter table public.profiles add column if not exists interview_credits integer not null default 0;
alter table public.profiles add column if not exists interview_credits_expires_at timestamptz;
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free', 'pro'));
alter table public.profiles drop constraint if exists profiles_interview_credits_check;
alter table public.profiles add constraint profiles_interview_credits_check check (interview_credits >= 0);

-- Free plan = 3 AI uses/day for NEW sign-ups (approved pricing). Existing rows keep their current limit;
-- to apply the new free limit to everyone, run once by hand (admins excluded):
--   update public.profiles set ai_daily_limit = 3 where role = 'user' and ai_daily_limit = 10;
alter table public.profiles alter column ai_daily_limit set default 3;

-- plan columns are server-managed: browser roles may update only display_name (column-level grant, as above).
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- ---------- payments: one row per checkout (server-written) ----------
create table if not exists public.payments (
  order_code      bigint primary key,                     -- random, not sequential (api/pay.js)
  user_id         uuid not null references auth.users (id) on delete cascade,
  product         text not null,                          -- pro_1m | pro_3m | pro_12m | interview_5
  amount          integer not null check (amount > 0),    -- VND, from the server price table
  plan_days       integer not null default 0 check (plan_days >= 0),
  credits         integer not null default 0 check (credits >= 0),
  credit_days     integer not null default 0 check (credit_days >= 0),
  status          text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  provider        text not null default 'payos',
  payment_link_id text,
  provider_ref    text unique,                            -- bank reference from the webhook
  raw             jsonb,                                  -- webhook data WITHOUT counter-account (payer bank) fields
  created_at      timestamptz not null default now(),
  paid_at         timestamptz
);

create index if not exists payments_user_created on public.payments (user_id, created_at desc);

alter table public.payments enable row level security;

drop policy if exists "payments: read own" on public.payments;
create policy "payments: read own" on public.payments
  for select using (auth.uid() = user_id);
-- no insert/update/delete policy: only the server (service role) writes payments
revoke insert, update, delete on public.payments from authenticated, anon;

-- Mark an order paid and grant what it bought — atomic and idempotent.
-- Returns 'activated' | 'duplicate' (already paid: nothing changes) | 'not_found' | 'amount_mismatch' | 'not_pending'.
create or replace function public.activate_plan(p_order_code bigint, p_amount integer, p_ref text default null, p_raw jsonb default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_pay payments%rowtype;
begin
  update payments
     set status = 'paid', paid_at = now(), provider_ref = coalesce(p_ref, provider_ref), raw = p_raw
   where order_code = p_order_code and status = 'pending' and amount = p_amount
  returning * into v_pay;

  if not found then
    select * into v_pay from payments where order_code = p_order_code;
    if not found then return 'not_found'; end if;
    if v_pay.status = 'paid' then return 'duplicate'; end if;
    if v_pay.amount <> p_amount then return 'amount_mismatch'; end if;
    return 'not_pending';
  end if;

  -- lock the profile row so two orders paid at the same moment both extend correctly
  perform 1 from profiles where id = v_pay.user_id for update;

  if v_pay.plan_days > 0 then
    update profiles
       set plan = 'pro',
           plan_expires_at = greatest(now(), coalesce(plan_expires_at, now())) + make_interval(days => v_pay.plan_days)
     where id = v_pay.user_id;
  end if;

  if v_pay.credits > 0 then
    update profiles
       set interview_credits = (case when interview_credits_expires_at is not null and interview_credits_expires_at > now()
                                     then interview_credits else 0 end) + v_pay.credits,
           interview_credits_expires_at = now() + make_interval(days => greatest(v_pay.credit_days, 1))
     where id = v_pay.user_id;
  end if;

  return 'activated';
end;
$$;

revoke all on function public.activate_plan(bigint, integer, text, jsonb) from public, anon, authenticated;

-- Quota with plans (replaces the T30 version above; same signature, so api/_lib.js consumeQuota is unchanged).
--   AI kinds (grade/review/run): daily limit = pro ? greatest(ai_daily_limit, 40) : ai_daily_limit;
--     interviews are NOT counted in the daily sum any more.
--   'interview': free 2 / week (Mon-Sun, Asia/Ho_Chi_Minh), pro 30 / calendar month; after that 1 interview
--     credit (if not expired). Returns the new count for the window, or -1 when nothing is left.
create or replace function public.consume_ai_quota(p_user uuid, p_kind text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_prof  profiles%rowtype;
  v_pro   boolean;
  v_limit integer;
  v_used  integer;
  v_day   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_from  date;
begin
  select * into v_prof from profiles where id = p_user for update;
  if not found then return -1; end if;
  v_pro := v_prof.plan_expires_at is not null and v_prof.plan_expires_at > now();

  if p_kind = 'interview' then
    if v_pro then
      v_limit := 30; v_from := date_trunc('month', v_day)::date;
    else
      v_limit := 2;  v_from := date_trunc('week', v_day)::date;
    end if;
    select coalesce(sum(count), 0) into v_used from ai_usage
     where user_id = p_user and kind = 'interview' and day >= v_from;
    if v_used >= v_limit then
      if v_prof.interview_credits > 0 and v_prof.interview_credits_expires_at is not null
         and v_prof.interview_credits_expires_at > now() then
        update profiles set interview_credits = interview_credits - 1 where id = p_user;
      else
        return -1;
      end if;
    end if;
  else
    v_limit := case when v_pro then greatest(v_prof.ai_daily_limit, 40) else v_prof.ai_daily_limit end;
    select coalesce(sum(count), 0) into v_used from ai_usage
     where user_id = p_user and day = v_day and kind <> 'interview';
    if v_used >= v_limit then return -1; end if;
  end if;

  insert into ai_usage (user_id, day, kind, count) values (p_user, v_day, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = ai_usage.count + 1;
  return v_used + 1;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, text) from public, anon, authenticated;

-- interviews used in the current week / month, for the account and pricing pages (own rows only)
create or replace view public.my_interview_usage
with (security_invoker = true) as
  select
    coalesce(sum(u.count) filter (where u.day >= date_trunc('week', (now() at time zone 'Asia/Ho_Chi_Minh')::date)::date), 0)::int as week,
    coalesce(sum(u.count) filter (where u.day >= date_trunc('month', (now() at time zone 'Asia/Ho_Chi_Minh')::date)::date), 0)::int as month
  from public.ai_usage u
  where u.user_id = auth.uid() and u.kind = 'interview';

grant select on public.my_interview_usage to authenticated;

-- ---------- T3326: code runs have their own budget, separate from the AI quota ----------
-- Idempotent: safe to re-run. Limits are NOT hard-coded here: api/_lib.js RUN_LIMITS (single source of truth)
-- passes them in. Runs are still recorded in ai_usage with kind 'run' (one row per user per day), so the
-- account page can show them, but they no longer count toward ai_daily_limit.
--   daily : free p_daily_free runs/day, pro p_daily_pro runs/day (Asia/Ho_Chi_Minh day)
--   burst : at most p_per_minute runs per user in a fixed 60-second window (protects the Wandbox upstream)
-- Returns the new daily run count, -1 when the daily run limit is reached, -2 when the burst limit is hit.

-- per-user burst window (server-written only: RLS on, no policies)
create table if not exists public.run_burst (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null default now(),
  count        integer not null default 0
);
alter table public.run_burst enable row level security;

create or replace function public.consume_run_quota(p_user uuid, p_daily_free integer, p_daily_pro integer, p_per_minute integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_prof  profiles%rowtype;
  v_limit integer;
  v_used  integer;
  v_burst run_burst%rowtype;
  v_day   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select * into v_prof from profiles where id = p_user for update;
  if not found then return -1; end if;
  v_limit := case when v_prof.plan_expires_at is not null and v_prof.plan_expires_at > now()
                  then p_daily_pro else p_daily_free end;

  select coalesce(sum(count), 0) into v_used from ai_usage
   where user_id = p_user and day = v_day and kind = 'run';
  if v_used >= v_limit then return -1; end if;

  insert into run_burst (user_id, window_start, count) values (p_user, now(), 0)
  on conflict (user_id) do nothing;
  select * into v_burst from run_burst where user_id = p_user for update;
  if v_burst.window_start <= now() - interval '60 seconds' then
    update run_burst set window_start = now(), count = 1 where user_id = p_user;
  elsif v_burst.count >= p_per_minute then
    return -2;
  else
    update run_burst set count = count + 1 where user_id = p_user;
  end if;

  insert into ai_usage (user_id, day, kind, count) values (p_user, v_day, 'run', 1)
  on conflict (user_id, day, kind) do update set count = ai_usage.count + 1;
  return v_used + 1;
end;
$$;

revoke all on function public.consume_run_quota(uuid, integer, integer, integer) from public, anon, authenticated;

-- AI quota without runs (replaces the T3003 version above; same signature, so api/_lib.js consumeQuota is
-- unchanged). Identical except the daily AI sum now excludes 'run' as well as 'interview'.
-- Runs go through consume_run_quota; a legacy call with p_kind = 'run' is still recorded but no longer counted.
create or replace function public.consume_ai_quota(p_user uuid, p_kind text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_prof  profiles%rowtype;
  v_pro   boolean;
  v_limit integer;
  v_used  integer;
  v_day   date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_from  date;
begin
  select * into v_prof from profiles where id = p_user for update;
  if not found then return -1; end if;
  v_pro := v_prof.plan_expires_at is not null and v_prof.plan_expires_at > now();

  if p_kind = 'interview' then
    if v_pro then
      v_limit := 30; v_from := date_trunc('month', v_day)::date;
    else
      v_limit := 2;  v_from := date_trunc('week', v_day)::date;
    end if;
    select coalesce(sum(count), 0) into v_used from ai_usage
     where user_id = p_user and kind = 'interview' and day >= v_from;
    if v_used >= v_limit then
      if v_prof.interview_credits > 0 and v_prof.interview_credits_expires_at is not null
         and v_prof.interview_credits_expires_at > now() then
        update profiles set interview_credits = interview_credits - 1 where id = p_user;
      else
        return -1;
      end if;
    end if;
  else
    v_limit := case when v_pro then greatest(v_prof.ai_daily_limit, 40) else v_prof.ai_daily_limit end;
    select coalesce(sum(count), 0) into v_used from ai_usage
     where user_id = p_user and day = v_day and kind not in ('interview', 'run');
    if v_used >= v_limit then return -1; end if;
  end if;

  insert into ai_usage (user_id, day, kind, count) values (p_user, v_day, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = ai_usage.count + 1;
  return v_used + 1;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, text) from public, anon, authenticated;

-- ---------- passcode_usage: global per-day ceiling for the shared owner passcode (APP_PASSCODE) ----------
-- api/_lib.js charge() calls consume_passcode_quota(PASSCODE_DAILY_LIMIT, default 200) for every AI call made with the
-- passcode instead of a user session. Day = Asia/Ho_Chi_Minh. Server only (service role). Safe to re-run.
create table if not exists public.passcode_usage (
  day   date primary key,
  count integer not null default 0
);
alter table public.passcode_usage enable row level security;   -- no policy: nobody but the service role can touch it

create or replace function public.consume_passcode_quota(p_limit integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_day  date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_used integer;
begin
  insert into passcode_usage (day, count) values (v_day, 0) on conflict (day) do nothing;
  select count into v_used from passcode_usage where day = v_day for update;
  if v_used >= p_limit then return -1; end if;
  update passcode_usage set count = count + 1 where day = v_day;
  return v_used + 1;
end;
$$;

revoke all on function public.consume_passcode_quota(integer) from public, anon, authenticated;
