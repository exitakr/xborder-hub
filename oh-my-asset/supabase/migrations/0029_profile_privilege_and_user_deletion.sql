-- 0029 — Close a privilege escalation, and let the admin delete a user.
--
-- ===========================================================================
-- PART 1 — THE VULNERABILITY
-- ===========================================================================
--
-- Migration 0001 wrote this, and it has been live ever since:
--
--   create policy "own profile" on public.profiles
--     for all using (auth.uid() = id) with check (auth.uid() = id);
--
-- `for all` includes UPDATE, and `profiles.is_admin` is a column on that row.
-- Row-level security in Postgres operates on ROWS; it cannot express "may
-- update this row but not that column". Supabase additionally grants table
-- privileges on everything in `public` to the `authenticated` role, so RLS was
-- the only gate — and RLS was satisfied.
--
-- Any signed-in user could therefore issue one request:
--
--   PATCH /rest/v1/profiles?id=eq.<their own id>
--   { "is_admin": true }
--
-- The anon key is published in the browser bundle by design, and their own JWT
-- satisfies `auth.uid() = id`. The write succeeded, and from that moment every
-- `is_admin()` check in the system returned true for them. That is not a
-- cosmetic flag — it is the single gate in front of:
--
--   admin_user_portfolios   every member's EMAIL ADDRESS, display name,
--                           holdings, transaction count, tracked value
--   admin_contact_messages  every support message, with the sender's email
--   admin_revenue_events    the revenue ledger
--   admin_members           the member list
--   merge_market_items      destructive edits to the shared catalogue
--   grant_unlimited         the paid product, for free
--
-- So: a complete breach of every user's personal data, reachable by any
-- registered account in a single HTTP request, with no exploit beyond knowing
-- the column name. 0017 set the flag on exactly one account, which made the
-- intent clear and did nothing to enforce it.
--
-- WHAT WAS NOT WRONG
--
-- Horizontal exposure was sound and is unchanged. `holdings`, `transactions`,
-- `price_reports` and `self_reported_prices` are all `auth.uid() = user_id`;
-- `entitlements` is own-row SELECT only; `contact_messages` grants INSERT and
-- no SELECT at all, so not even its author can read it back. No ordinary user
-- could read another's data. The hole was vertical: becoming the admin.
--
-- THE FIX, IN TWO LAYERS
--
-- Column privileges are the correct Postgres mechanism and are checked in
-- ADDITION to RLS, so they say what RLS cannot. The trigger is the second
-- layer, because column grants are bypassed by any SECURITY DEFINER function
-- (which runs as the table owner) — and this codebase has fifty-two of them.
-- One careless `update profiles set ...` in a future function would reopen
-- this; the trigger means it cannot.

-- ---------------------------------------------------------------------------
-- layer 1: a user may write only the three columns that are theirs to write
-- ---------------------------------------------------------------------------
-- The only legitimate client writes are the account screen's display name,
-- display currency and language — verified against apps/web/app/mypage and
-- apps/mobile/app/(tabs)/account. Everything else on this row is set by the
-- system: is_admin by an operator, level_peak by set_level_peak,
-- stripe_customer_id by the Stripe webhook, all of which are SECURITY DEFINER
-- and so unaffected by these grants.
revoke insert, update on public.profiles from authenticated;
revoke insert, update on public.profiles from anon;

grant update (display_name, base_currency, locale) on public.profiles to authenticated;

-- INSERT stays revoked: rows are created by `handle_new_user`, a SECURITY
-- DEFINER trigger on auth.users, which does not need the grant. Leaving it
-- would allow a user whose row was somehow missing to create it with
-- is_admin = true.

-- ---------------------------------------------------------------------------
-- layer 2: is_admin cannot be changed by the account it belongs to
-- ---------------------------------------------------------------------------
/**
 * Refuse any change to `is_admin` that does not come from a privileged caller.
 *
 * `may_grant_entitlements()` (migration 0015) is true for an admin and for the
 * service role, and false for an ordinary session — including inside a
 * SECURITY DEFINER function invoked by one, because it reads `auth.jwt()` and
 * `auth.uid()` rather than the effective database role. That is exactly the
 * distinction wanted here: the question is who ASKED, not whose privileges the
 * statement is running under.
 *
 * Deliberately not a policy. A policy on `profiles` would have to be written
 * so that it cannot be OR-ed away by a later permissive policy, and RLS still
 * could not see which column changed. A trigger sees the old and new row.
 */
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin
     and not public.may_grant_entitlements() then
    raise exception 'is_admin may only be changed by an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;
create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ---------------------------------------------------------------------------
-- re-assert the single owner
-- ---------------------------------------------------------------------------
-- 0017 did this once. If anybody exploited the gap above, the flag is still
-- set on their account, and nothing so far would have removed it. Run again
-- now that it cannot be set back.
update public.profiles set is_admin = false
 where is_admin = true
   and id <> (select id from auth.users where lower(email) = 'exitakr@gmail.com');

update public.profiles set is_admin = true
 where id = (select id from auth.users where lower(email) = 'exitakr@gmail.com');

-- ---------------------------------------------------------------------------
-- a guard that fails the migration rather than the next pentest
-- ---------------------------------------------------------------------------
do $$
declare
  v_cols text;
begin
  -- Anything beyond the three intended columns means a later migration has
  -- re-granted the table, and this file's protection is gone.
  select string_agg(column_name, ', ' order by column_name) into v_cols
    from information_schema.column_privileges
   where grantee = 'authenticated'
     and table_schema = 'public'
     and table_name = 'profiles'
     and privilege_type = 'UPDATE';

  if v_cols is distinct from 'base_currency, display_name, locale' then
    raise exception
      'profiles UPDATE grants are wrong: expected only display_name, base_currency, locale; found: %',
      coalesce(v_cols, '(none)');
  end if;
end $$;

-- ===========================================================================
-- PART 2 — deleting a user
-- ===========================================================================
--
-- Needed for a reason beyond tidiness: APPI in Japan and the PDPA in Singapore
-- both give a person the right to have their data erased, and the privacy
-- policy published at /legal/privacy promises it. Until now the only way to
-- honour a request was the user doing it themselves — which is no use when the
-- request arrives by email, from someone who has lost access to their account.

create table if not exists public.admin_audit (
  id          uuid primary key default gen_random_uuid(),
  actor       uuid references auth.users(id) on delete set null,
  actor_email text,
  action      text not null,
  /* Who or what it was done to. Kept as text, not a foreign key: the whole
     point of some of these entries is that the referenced row is now gone. */
  subject     text,
  detail      text,
  created_at  timestamptz not null default now()
);

alter table public.admin_audit enable row level security;
-- No policy: read through admin_audit_log, which re-checks is_admin() in the
-- body. A table with RLS enabled and no policy is readable by nobody, which is
-- the right default for a privileged action log.

create index if not exists admin_audit_created_idx on public.admin_audit (created_at desc);

comment on table public.admin_audit is
  'Irreversible administrative actions, recorded with who performed them. '
  'Deleting a user cannot be undone, and "who deleted this account and when" '
  'is a question a regulator, a buyer and the user themselves may all ask.';

/**
 * Delete a user and everything of theirs.
 *
 * Every table keyed on the user cascades from `auth.users` (verified across
 * 0001, 0006, 0007, 0015), so one delete there removes holdings, transactions,
 * price reports, self-reported valuations and entitlements. Two tables are
 * deliberately `on delete set null` instead and keep their rows:
 *
 *   contact_messages  a support thread outlives the account it was about,
 *                     which is often exactly when it matters
 *   revenue_events    revenue that was earned stays on the books; erasing it
 *                     with the customer would falsify the accounts
 *
 * The email captured in `admin_audit` is the actor's, not the subject's — the
 * subject's address is the thing being erased, and copying it into a log that
 * survives the deletion would defeat the deletion.
 *
 * WHAT THIS FUNCTION CANNOT DO
 *
 * Remove the holding photos. Postgres refuses a direct DELETE on
 * `storage.objects` (storage.protect_delete), on purpose: deleting the row
 * while the file stays behind is how a bucket fills with objects nothing
 * references. They have to go through the Storage API, so the application
 * clears them BEFORE calling this — see apps/web/app/admin/user-actions.ts.
 * Deleting a user with SQL alone therefore leaves their photos in the private
 * bucket as unreferenced files: a storage cost, not an exposure, and clearable
 * afterwards from the Storage browser.
 *
 * REFUSALS
 *
 * Self-deletion is refused. An admin who deletes their own account removes the
 * only route back into the dashboard, and `delete_my_account` already exists
 * for someone who genuinely wants to leave.
 *
 * Deleting another admin is refused. It is not needed for a data-erasure
 * request, and it is the one call that could leave the product with no
 * administrator at all.
 */
create or replace function public.admin_delete_user(p_user uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if p_user is null then
    raise exception 'no user given';
  end if;
  if p_user = v_actor then
    raise exception 'cannot_delete_self';
  end if;
  if coalesce((select is_admin from public.profiles where id = p_user), false) then
    raise exception 'cannot_delete_admin';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    raise exception 'unknown_user';
  end if;

  -- Written BEFORE the delete: the subject row has to still exist for the
  -- holdings count to mean anything, and an audit entry that depends on the
  -- delete succeeding is an audit entry missing for every failed attempt.
  insert into public.admin_audit (actor, actor_email, action, subject, detail)
  values (
    v_actor,
    (select email::text from auth.users where id = v_actor),
    'delete_user',
    p_user::text,
    coalesce(nullif(btrim(p_reason), ''), 'no reason given')
      || ' / holdings=' || (select count(*) from public.holdings where user_id = p_user)
      || ' transactions=' || (select count(*) from public.transactions where user_id = p_user)
  );

  -- Explicit rather than relying only on the cascade. The cascade is correct
  -- today; this stays correct if a future table forgets one.
  delete from public.transactions         where user_id = p_user;
  delete from public.holdings             where user_id = p_user;
  delete from public.price_reports        where user_id = p_user;
  delete from public.self_reported_prices where user_id = p_user;
  delete from public.entitlements         where user_id = p_user;
  delete from public.profiles             where id = p_user;
  delete from auth.users                  where id = p_user;
end;
$$;

grant execute on function public.admin_delete_user(uuid, text) to authenticated;

/**
 * Hand the administrator role to somebody else.
 *
 * The counterpart to the trigger above: now that `is_admin` cannot be set
 * through PostgREST, there has to be a sanctioned route, or handing the
 * product over at sale means editing the database by hand. Exactly one admin
 * at a time, which is also what 0017 intended.
 */
create or replace function public.admin_transfer_ownership(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_actor  uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select id into v_target from auth.users where lower(email) = lower(btrim(p_email));
  if v_target is null then
    raise exception 'unknown_user';
  end if;

  insert into public.admin_audit (actor, actor_email, action, subject, detail)
  values (v_actor, (select email::text from auth.users where id = v_actor),
          'transfer_ownership', v_target::text, 'to ' || btrim(p_email));

  -- One admin at a time. The new one is set before the old one is cleared, so
  -- a failure between the two statements cannot leave zero administrators.
  update public.profiles set is_admin = true  where id = v_target;
  update public.profiles set is_admin = false where id <> v_target and is_admin = true;
end;
$$;

grant execute on function public.admin_transfer_ownership(text) to authenticated;

/** The log, for the dashboard and for anyone asking who did what. */
create or replace function public.admin_audit_log(p_limit int default 200)
returns setof public.admin_audit
language sql
security definer
stable
set search_path = public
as $$
  select * from public.admin_audit
  where public.is_admin()
  order by created_at desc
  limit p_limit;
$$;

grant execute on function public.admin_audit_log(int) to authenticated;
