-- ============================================================================
-- LANGUWAY CENTRAL PROJECT -- PROPOSED SCHEMA (v0.1, NOT APPLIED ANYWHERE)
-- Target: a NEW, free-tier Supabase project dedicated to LANGUWAY ID + statistics.
-- This file only DESCRIBES the design for review. Nothing here has been run.
-- It implements exactly the RPC contract that the English and German sites
-- already expect (see CENTRAL-SETUP.md in Languway-German):
--   site_progress_get/put, site_issue_cert, site_verify_cert, site_delete_my_data,
--   central_log, central_log_error, site_push_subscribe/unsubscribe
-- plus profile, account and admin functions for LANGUWAY MAIN.
--
-- Security rules used throughout:
--  * RLS enabled on every table; anon/authenticated get NO direct table grants.
--  * Browsers only call RPC functions (SECURITY DEFINER, fixed search_path).
--  * No service_role key is ever used in a browser or committed to GitHub.
--  * Admin = row in public.admins, set ONLY by the owner via the SQL editor.
--  * Progress is keyed by (user_id, site_id): one site can never read another's rows.
-- ============================================================================

-- ---------- helpers ---------------------------------------------------------
create or replace function public.lw_site_ok(p text) returns boolean
language sql immutable as $$ select p in ('main','translate','english','spanish','german') $$;

create or replace function public.lw_learn_site_ok(p text) returns boolean
language sql immutable as $$ select p in ('english','spanish','german') $$;

-- ---------- tables ----------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  display_name   text check (char_length(display_name) <= 60),
  ui_lang        text not null default 'en' check (ui_lang in ('en','ar','de','es')),
  explain_lang   text not null default 'en' check (explain_lang in ('en','ar','de','es')),
  age_band       text check (age_band in ('child','teen','adult','senior')),   -- optional, self-declared
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.site_progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  site_id    text not null check (public.lw_learn_site_ok(site_id)),
  data       jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 204800), -- 200 KB cap
  updated_at timestamptz not null default now(),
  primary key (user_id, site_id)
);

create table public.site_certs (
  code      text primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  site_id   text not null check (public.lw_learn_site_ok(site_id)),
  kind      text not null check (kind in ('level','stage','final')),
  n         int  not null check (n between 0 and 100),
  issued_at timestamptz not null default now(),
  unique (user_id, site_id, kind, n)
);

create table public.push_subscriptions (
  user_id  uuid not null references auth.users(id) on delete cascade,
  site_id  text not null check (public.lw_site_ok(site_id)),
  endpoint text not null,
  sub      jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

-- anonymous, aggregated-by-design usage events (no user id, no IP stored)
create table public.stat_events (
  id      bigint generated always as identity primary key,
  site_id text not null check (public.lw_site_ok(site_id)),
  day     date not null,
  name    text not null check (char_length(name) <= 40),
  props   jsonb not null default '{}'::jsonb check (octet_length(props::text) <= 1024),
  created_at timestamptz not null default now()
);
create index stat_events_site_day on public.stat_events (site_id, day);

create table public.error_events (
  id      bigint generated always as identity primary key,
  site_id text not null check (public.lw_site_ok(site_id)),
  day     date not null default current_date,
  kind    text not null check (char_length(kind) <= 20),
  msg     text not null check (char_length(msg) <= 400),
  stack   text check (char_length(stack) <= 600),
  props   jsonb not null default '{}'::jsonb check (octet_length(props::text) <= 1024),
  created_at timestamptz not null default now()
);
create index error_events_site_day on public.error_events (site_id, day);

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role    text not null default 'owner' check (role in ('owner','viewer')),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- lock everything down --------------------------------------------
alter table public.profiles           enable row level security;
alter table public.site_progress      enable row level security;
alter table public.site_certs         enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.stat_events        enable row level security;
alter table public.error_events       enable row level security;
alter table public.admins             enable row level security;
alter table public.audit_log          enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- direct (own-row) policies, as a second line of defence; RPCs below are the normal path
create policy profiles_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy progress_own on public.site_progress
  for select to authenticated using (user_id = auth.uid());
grant select on public.profiles, public.site_progress to authenticated;
-- (no policies on stat_events / error_events / admins / audit_log / push / certs: API cannot touch them)

-- ---------- profile bootstrap ----------------------------------------------
create or replace function public.lw_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)), 60))
  on conflict do nothing;
  return new;
end $$;
create trigger lw_on_auth_user_created after insert on auth.users
  for each row execute function public.lw_handle_new_user();

-- ---------- admin check ------------------------------------------------------
create or replace function public.lw_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ---------- user-facing RPCs (contract used by the sites) -------------------
create or replace function public.site_progress_get(p_site text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if auth.uid() is null or not public.lw_learn_site_ok(p_site) then return '{}'::jsonb; end if;
  select data into r from public.site_progress where user_id = auth.uid() and site_id = p_site;
  return coalesce(r, '{}'::jsonb);
end $$;

create or replace function public.site_progress_put(p_site text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'auth' using errcode = '28000'; end if;
  if not public.lw_learn_site_ok(p_site) then raise exception 'site' using errcode = '22023'; end if;
  insert into public.site_progress (user_id, site_id, data, updated_at)
  values (auth.uid(), p_site, coalesce(p_data,'{}'::jsonb), now())
  on conflict (user_id, site_id) do update set data = excluded.data, updated_at = now();
end $$;

create or replace function public.site_issue_cert(p_site text, p_kind text, p_n int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text; r public.site_certs;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'session'); end if;
  if not public.lw_learn_site_ok(p_site) or p_kind not in ('level','stage','final') then
    return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;
  -- NOTE: eligibility (the learner really passed) must be validated here once the progress
  -- data shape is agreed with each site; until then certificates are NOT issued server-side.
  return jsonb_build_object('ok', false, 'error', 'not_enabled');
end $$;

create or replace function public.site_verify_cert(p_site text, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select c.site_id, c.kind, c.n, c.issued_at, p.display_name into r
  from public.site_certs c join public.profiles p on p.id = c.user_id
  where c.code = upper(left(coalesce(p_code,''), 24)) and c.site_id = p_site;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'site', r.site_id, 'kind', r.kind, 'n', r.n,
                            'issued', r.issued_at, 'name', r.display_name);
end $$;

create or replace function public.site_delete_my_data(p_site text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'session'); end if;
  delete from public.site_progress where user_id = auth.uid() and site_id = p_site;
  delete from public.site_certs    where user_id = auth.uid() and site_id = p_site;
  delete from public.push_subscriptions where user_id = auth.uid() and site_id = p_site;
  return jsonb_build_object('ok', true);
end $$;

-- anonymous events: validated, size-limited, no identifiers stored
create or replace function public.central_log(p_site text, p_events jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare e jsonb; n int := 0;
begin
  if not public.lw_site_ok(p_site) or jsonb_typeof(p_events) <> 'array' then return; end if;
  for e in select * from jsonb_array_elements(p_events) loop
    exit when n >= 100;
    n := n + 1;
    insert into public.stat_events (site_id, day, name, props)
    values (p_site,
            case when (e->>'day') ~ '^\d{4}-\d{2}-\d{2}$' then (e->>'day')::date else current_date end,
            left(coalesce(e->>'n','event'), 40),
            -- whitelist of allowed keys only
            coalesce((select jsonb_object_agg(k, left(v, 40))
                      from jsonb_each_text(e) as t(k, v)
                      where k in ('d','b','ui','ab','s','lv','load','dom','ttfb')), '{}'::jsonb));
  end loop;
end $$;

create or replace function public.central_log_error(p_site text, p_errors jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare e jsonb; n int := 0;
begin
  if not public.lw_site_ok(p_site) or jsonb_typeof(p_errors) <> 'array' then return; end if;
  for e in select * from jsonb_array_elements(p_errors) loop
    exit when n >= 20;
    n := n + 1;
    insert into public.error_events (site_id, kind, msg, stack)
    values (p_site, left(coalesce(e->>'kind','js'), 20), left(coalesce(e->>'msg',''), 400), left(e->>'stack', 600));
  end loop;
end $$;

create or replace function public.site_push_subscribe(p_site text, p_sub jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.lw_site_ok(p_site) or (p_sub->>'endpoint') is null then
    return jsonb_build_object('ok', false); end if;
  insert into public.push_subscriptions (user_id, site_id, endpoint, sub)
  values (auth.uid(), p_site, p_sub->>'endpoint', p_sub)
  on conflict (user_id, endpoint) do update set sub = excluded.sub, site_id = excluded.site_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.site_push_unsubscribe(p_site text, p_endpoint text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  delete from public.push_subscriptions where user_id = auth.uid() and endpoint = p_endpoint;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- account center (LANGUWAY MAIN) -----------------------------------
create or replace function public.profile_get() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(to_jsonb(p) - 'id', '{}'::jsonb) from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.profile_put(p_name text, p_ui text, p_explain text, p_age text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'session'); end if;
  update public.profiles set
    display_name = left(nullif(trim(p_name),''), 60),
    ui_lang      = case when p_ui in ('en','ar','de','es') then p_ui else ui_lang end,
    explain_lang = case when p_explain in ('en','ar','de','es') then p_explain else explain_lang end,
    age_band     = case when p_age in ('child','teen','adult','senior') then p_age else null end,
    updated_at   = now()
  where id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.my_sites() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('site', site_id, 'updated', updated_at)), '[]'::jsonb)
  from public.site_progress where user_id = auth.uid()
$$;

-- full export of the caller's own data (GDPR-style portability)
create or replace function public.my_export() returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'profile',  (select to_jsonb(p) - 'id' from public.profiles p where p.id = auth.uid()),
    'progress', (select coalesce(jsonb_agg(jsonb_build_object('site', site_id, 'data', data, 'updated', updated_at)), '[]'::jsonb)
                 from public.site_progress where user_id = auth.uid()),
    'certificates', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'site', site_id, 'kind', kind, 'n', n, 'issued', issued_at)), '[]'::jsonb)
                 from public.site_certs where user_id = auth.uid()))
$$;

-- erase the caller's account and everything attached (FK cascade). Irreversible.
create or replace function public.delete_my_account() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'session'); end if;
  delete from auth.users where id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- ---------- admin RPCs (read-only; every one checks lw_is_admin()) -----------
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.lw_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users_total',  (select count(*) from auth.users),
    'users_new_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_active_7d', (select count(distinct user_id) from public.site_progress where updated_at > now() - interval '7 days'),
    'by_site', (select coalesce(jsonb_object_agg(site_id, n), '{}'::jsonb)
                from (select site_id, count(*) n from public.site_progress group by 1) s),
    'events_7d', (select count(*) from public.stat_events where day > current_date - 7),
    'errors_7d', (select count(*) from public.error_events where day > current_date - 7));
end $$;

create or replace function public.admin_site_stats(p_site text, p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d int := least(greatest(coalesce(p_days,14),1),90);
begin
  if not public.lw_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not public.lw_site_ok(p_site) then raise exception 'site' using errcode = '22023'; end if;
  return jsonb_build_object(
    'site', p_site,
    'learners', (select count(*) from public.site_progress where site_id = p_site),
    'active_7d', (select count(*) from public.site_progress where site_id = p_site and updated_at > now() - interval '7 days'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'n', n) order by day), '[]'::jsonb)
              from (select day, count(*) n from public.stat_events
                    where site_id = p_site and day > current_date - d group by day) x),
    'top_events', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'n', n)), '[]'::jsonb)
              from (select name, count(*) n from public.stat_events
                    where site_id = p_site and day > current_date - d group by name order by n desc limit 10) x),
    'devices', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
              from (select coalesce(props->>'d','?') k, count(*) n from public.stat_events
                    where site_id = p_site and day > current_date - d group by 1) x),
    'ui_langs', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
              from (select coalesce(props->>'ui','?') k, count(*) n from public.stat_events
                    where site_id = p_site and day > current_date - d group by 1) x),
    'errors', (select count(*) from public.error_events where site_id = p_site and day > current_date - d));
end $$;

-- users listing with a MASKED e-mail (never passwords, never tokens)
create or replace function public.admin_users(p_search text default '', p_limit int default 25, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.lw_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(row_to_json(u)), '[]'::jsonb) from (
    select a.id,
           regexp_replace(a.email, '^(.{2}).*(@.*)$', '\1***\2') as email_masked,
           p.display_name, a.created_at, a.last_sign_in_at,
           (select coalesce(jsonb_agg(site_id), '[]'::jsonb) from public.site_progress s where s.user_id = a.id) as sites
    from auth.users a left join public.profiles p on p.id = a.id
    where coalesce(p_search,'') = '' or a.email ilike '%'||p_search||'%' or p.display_name ilike '%'||p_search||'%'
    order by a.created_at desc
    limit least(coalesce(p_limit,25),100) offset greatest(coalesce(p_offset,0),0)) u);
end $$;

create or replace function public.admin_errors(p_site text default null, p_limit int default 50) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.lw_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(row_to_json(e)), '[]'::jsonb) from (
    select site_id, day, kind, msg, left(stack, 300) as stack from public.error_events
    where p_site is null or site_id = p_site order by id desc limit least(coalesce(p_limit,50),200)) e);
end $$;

-- ---------- privileges: functions callable from the browser ------------------
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.site_verify_cert(text,text), public.central_log(text,jsonb), public.central_log_error(text,jsonb)
  to anon, authenticated;
grant execute on function
  public.site_progress_get(text), public.site_progress_put(text,jsonb), public.site_issue_cert(text,text,int),
  public.site_delete_my_data(text), public.site_push_subscribe(text,jsonb), public.site_push_unsubscribe(text,text),
  public.profile_get(), public.profile_put(text,text,text,text), public.my_sites(), public.my_export(),
  public.delete_my_account(),
  public.admin_overview(), public.admin_site_stats(text,int), public.admin_users(text,int,int), public.admin_errors(text,int)
  to authenticated;

-- ---------- retention (run as a scheduled job later; free tier has pg_cron) --
-- delete from public.stat_events  where day < current_date - 180;
-- delete from public.error_events where day < current_date - 90;

-- ---------- first admin (run ONCE by the owner in the SQL editor, after sign-up) ----
-- insert into public.admins (user_id, role) select id, 'owner' from auth.users where email = '<OWNER EMAIL>';
