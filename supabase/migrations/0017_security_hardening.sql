-- ============================================================
-- 0017_security_hardening.sql — 権限昇格・なりすまし・スパムの遮断
--
-- 実行順: 0001 → … → 0016 → このファイル
-- Supabase Dashboard → SQL Editor に貼り付けて実行してください。冪等です。
--
-- 背景: anon key はブラウザに公開されるため、会員は Server Actions を
-- 通らず PostgREST を直接叩ける。アプリ側の検証だけでは防御にならず、
-- 最終防衛線は必ず DB に置く。
-- ============================================================

------------------------------------------------------------
-- 1. profiles: is_admin / is_premium を会員が書き換えられないようにする
--    (RLS は「自分の行」は守るが「どの列か」は守らない)
------------------------------------------------------------
create or replace function public.tg_guard_profile()
returns trigger language plpgsql set search_path = public as $$
declare step jsonb; kv record;
begin
  -- SQL Editor / service_role / SECURITY DEFINER 関数は対象外
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.is_admin or new.is_premium then
      raise exception 'forbidden_column' using errcode = '42501';
    end if;
  elsif new.is_admin is distinct from old.is_admin
     or new.is_premium is distinct from old.is_premium then
    raise exception 'forbidden_column' using errcode = '42501';
  end if;

  -- 会員一覧 RPC は career / visibility_settings を ::int / ::boolean に
  -- キャストする。不正値が 1 行あるだけで一覧が全員分エラーになるため弾く。
  if char_length(coalesce(new.display_name, '')) > 60
     or char_length(coalesce(new.bio, '')) > 2000
     or pg_column_size(new.career) > 100000 then
    raise exception 'invalid_profile' using errcode = '23514';
  end if;
  if jsonb_typeof(new.career) = 'array' then
    for step in select * from jsonb_array_elements(new.career) loop
      if jsonb_typeof(step) <> 'object'
         or coalesce(step->>'startYear', '') !~ '^([0-9]{4})?$'
         or coalesce(step->>'startMonth', '') !~ '^([0-9]{1,2})?$'
         or coalesce(step->>'current', 'false') not in ('true', 'false') then
        raise exception 'invalid_profile' using errcode = '23514';
      end if;
    end loop;
  end if;
  if jsonb_typeof(new.visibility_settings) is distinct from 'object' then
    raise exception 'invalid_profile' using errcode = '23514';
  end if;
  for kv in select * from jsonb_each(new.visibility_settings) loop
    if jsonb_typeof(kv.value) <> 'boolean' then
      raise exception 'invalid_profile' using errcode = '23514';
    end if;
  end loop;
  return new;
end; $$;

drop trigger if exists a_guard on public.profiles;
create trigger a_guard before insert or update on public.profiles
  for each row execute function public.tg_guard_profile();

------------------------------------------------------------
-- 2. threads / comments: 件数の水増し・付け替えを禁止
------------------------------------------------------------
create or replace function public.tg_guard_thread()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.ups_count := 0; new.downs_count := 0; new.replies_count := 0;
    new.created_at := now();
  else
    new.id := old.id; new.author_id := old.author_id;
    new.ups_count := old.ups_count; new.downs_count := old.downs_count;
    new.replies_count := old.replies_count; new.created_at := old.created_at;
  end if;
  return new;
end; $$;

drop trigger if exists a_guard on public.threads;
create trigger a_guard before insert or update on public.threads
  for each row execute function public.tg_guard_thread();

create or replace function public.tg_guard_comment()
returns trigger language plpgsql set search_path = public as $$
declare p_thread uuid; p_parent uuid;
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'UPDATE' then
    new.id := old.id; new.author_id := old.author_id;
    new.thread_id := old.thread_id; new.parent_id := old.parent_id;
    new.ups_count := old.ups_count; new.downs_count := old.downs_count;
    new.created_at := old.created_at;
    return new;
  end if;
  new.ups_count := 0; new.downs_count := 0; new.created_at := now();
  if new.parent_id is not null then
    select thread_id, parent_id into p_thread, p_parent
      from public.comments where id = new.parent_id;
    if p_thread is distinct from new.thread_id then
      raise exception 'invalid_parent' using errcode = '23514';
    end if;
    -- 返信は 1 階層に揃える(UI と同じ)
    new.parent_id := coalesce(p_parent, new.parent_id);
  end if;
  return new;
end; $$;

drop trigger if exists a_guard on public.comments;
create trigger a_guard before insert or update on public.comments
  for each row execute function public.tg_guard_comment();

------------------------------------------------------------
-- 3. Coffee Chat: 申請者による自己承認・宛先の差し替えを禁止
--    承認 / 辞退できるのは受信者だけ、取消できるのは申請者だけ
------------------------------------------------------------
create or replace function public.accepts_coffee_chat(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce((visibility_settings->>'allow_coffee_chat')::boolean, true)
                     from public.profiles where id = p_id), false);
$$;
revoke all on function public.accepts_coffee_chat(uuid) from public, anon;
grant execute on function public.accepts_coffee_chat(uuid) to authenticated;

create or replace function public.tg_guard_cc_request()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.chat_room_id := null;
    new.responded_at := null; new.created_at := now();
    if not public.accepts_coffee_chat(new.to_user_id) then
      raise exception 'cc_not_accepting' using errcode = '42501';
    end if;
    if exists (select 1 from public.coffee_chat_requests r
                where r.from_user_id = new.from_user_id
                  and r.to_user_id = new.to_user_id and r.status = 'pending') then
      raise exception 'cc_duplicate' using errcode = '23505';
    end if;
    return new;
  end if;

  new.id := old.id; new.from_user_id := old.from_user_id;
  new.to_user_id := old.to_user_id; new.message := old.message;
  new.preferred_when := old.preferred_when;
  new.chat_room_id := old.chat_room_id; new.created_at := old.created_at;
  if new.status is distinct from old.status and not (
       (old.status = 'pending' and auth.uid() = old.to_user_id
          and new.status in ('approved', 'rejected'))
    or (old.status = 'pending' and auth.uid() = old.from_user_id
          and new.status = 'cancelled')
    or (old.status = 'approved' and new.status = 'completed')
  ) then
    raise exception 'cc_invalid_transition' using errcode = '42501';
  end if;
  return new;
end; $$;

-- トリガは名前順に発火する。cc_requests_create_room より先に走らせる
drop trigger if exists a_guard on public.coffee_chat_requests;
create trigger a_guard before insert or update on public.coffee_chat_requests
  for each row execute function public.tg_guard_cc_request();

------------------------------------------------------------
-- 4. 申請・通知: 会員が触れる列を絞る
------------------------------------------------------------
create or replace function public.tg_guard_community_request()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  new.status := 'pending'; new.reviewer_note := null; new.reviewed_at := null;
  return new;
end; $$;
drop trigger if exists a_guard on public.community_requests;
create trigger a_guard before insert on public.community_requests
  for each row execute function public.tg_guard_community_request();

revoke update on public.notifications from anon, authenticated;
grant update (read) on public.notifications to authenticated;

------------------------------------------------------------
-- 5. 今日の質問: 任意の文章を運営名義で投稿できた穴を塞ぐ
--    タイトル・本文は引数を信用せず DB のマスタから決める。
--    質問を変えるときは app/home/dailyQuestions.ts と両方更新すること。
------------------------------------------------------------
create table if not exists public.daily_questions (
  idx int primary key, q text not null, category text not null
);
alter table public.daily_questions enable row level security;
insert into public.daily_questions (idx, q, category) values
  (0, '海外転職で一番不安だったことは何ですか?', 'career'),
  (1, '現地での最初の3ヶ月、何が一番大変でしたか?', 'life'),
  (2, 'ビザ申請で「これは知っておきたかった」と思ったことは?', 'visa'),
  (3, '海外移住して年収はどう変わりましたか?', 'salary'),
  (4, '家族の反対、どう乗り越えましたか?', 'family'),
  (5, '英語面接の対策、実際に効いたものは?', 'career'),
  (6, '現地の家探しで失敗したこと・成功したことは?', 'life'),
  (7, '海外で働いて「日本の方が良かった」と思うことは?', 'life'),
  (8, '初めてのオファー交渉、どう進めましたか?', 'salary'),
  (9, '子どもの学校選び、何を基準にしましたか?', 'family'),
  (10, 'レジュメ(英文履歴書)で工夫したポイントは?', 'career'),
  (11, '現地の医療、実際どうでしたか?', 'life'),
  (12, '永住権(PR)取得までのリアルなタイムラインは?', 'visa'),
  (13, '海外での税金・確定申告、最初に何を調べましたか?', 'salary'),
  (14, '配偶者のキャリア、移住後どうなりましたか?', 'family'),
  (15, 'LinkedIn 経由の転職、実際うまくいきましたか?', 'career'),
  (16, '現地で友達を作るのに効いた方法は?', 'life'),
  (17, 'ビザスポンサー付き求人、どうやって見つけましたか?', 'visa'),
  (18, '生活コストで一番想定外だった出費は?', 'salary'),
  (19, '親の介護と海外勤務、どう両立していますか?', 'family'),
  (20, '海外で評価される日本人の強みって何だと思いますか?', 'career'),
  (21, '帰国か残留か、迷ったときの判断軸は?', 'career'),
  (22, '現地チームとの文化の違い、一番驚いたことは?', 'career'),
  (23, '海外就職の情報収集、何が一番役に立ちましたか?', 'career'),
  (24, '移住前にやっておいて良かった準備は?', 'life'),
  (25, '現地の銀行口座・クレジットカード、最初の壁は?', 'life'),
  (26, 'ビザ更新のたびに緊張すること、ありますか?', 'visa'),
  (27, 'ストックオプション・RSU、日本と何が違いましたか?', 'salary'),
  (28, '単身赴任と家族帯同、選んだ理由は?', 'family'),
  (29, '今の国を選んだ決め手は何でしたか?', 'career')
on conflict (idx) do update set q = excluded.q, category = excluded.category;

create or replace function public.get_or_create_daily_question_thread(
  p_qdate date, p_title text, p_body text, p_category text
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_thread uuid; v_author uuid; v_q text; v_cat text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_qdate is null or p_qdate not between current_date - 1 and current_date + 1 then
    raise exception 'invalid_date' using errcode = '22008';
  end if;

  select thread_id into v_thread from public.daily_question_threads where qdate = p_qdate;
  if v_thread is not null then return v_thread; end if;

  select d.q, d.category into v_q, v_cat from public.daily_questions d
   where d.idx = (extract(year from p_qdate)::int * 366 + extract(doy from p_qdate)::int - 1)
                 % (select count(*) from public.daily_questions)::int;

  select id into v_author from public.profiles where is_admin order by created_at limit 1;
  v_author := coalesce(v_author, auth.uid());

  insert into public.threads (author_id, category, title, body)
  values (v_author, v_cat, v_q, '「' || v_q || '」' || E'\n\n'
          || '今日の質問です。あなたの経験・考えをコメントで教えてください。')
  returning id into v_thread;
  begin
    insert into public.daily_question_threads (qdate, thread_id) values (p_qdate, v_thread);
  exception when unique_violation then
    delete from public.threads where id = v_thread;
    select thread_id into v_thread from public.daily_question_threads where qdate = p_qdate;
  end;
  return v_thread;
end; $$;
revoke all on function public.get_or_create_daily_question_thread(date, text, text, text) from public, anon;

------------------------------------------------------------
-- 6. レート制限
------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.rate_limits (
  bucket text not null, key text not null, window_start timestamptz not null,
  hits int not null default 0, primary key (bucket, key, window_start)
);

create or replace function private.consume(
  p_bucket text, p_key text, p_max int, p_window interval
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_start timestamptz; v_hits int;
begin
  v_start := date_bin(p_window, now(), timestamptz '2000-01-01');
  insert into private.rate_limits as r (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_start, 1)
  on conflict (bucket, key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '2 days';
  end if;
  return v_hits <= p_max;
end; $$;

-- 6a. 投稿系: 会員 ID ごと。anon key での直叩きにも効く
create or replace function public.tg_rate_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if; -- SQL Editor / service_role
  if not private.consume(tg_table_name, auth.uid()::text, tg_argv[0]::int, tg_argv[1]::interval) then
    raise exception 'rate_limited' using errcode = 'PT429';
  end if;
  return new;
end; $$;

drop trigger if exists b_rate on public.threads;
create trigger b_rate before insert on public.threads
  for each row execute function public.tg_rate_limit('5', '1 hour');
drop trigger if exists b_rate on public.comments;
create trigger b_rate before insert on public.comments
  for each row execute function public.tg_rate_limit('10', '5 minutes');
drop trigger if exists b_rate on public.chat_messages;
create trigger b_rate before insert on public.chat_messages
  for each row execute function public.tg_rate_limit('30', '1 minute');
drop trigger if exists b_rate on public.reactions;
create trigger b_rate before insert on public.reactions
  for each row execute function public.tg_rate_limit('60', '1 minute');
drop trigger if exists b_rate on public.coffee_chat_requests;
create trigger b_rate before insert on public.coffee_chat_requests
  for each row execute function public.tg_rate_limit('10', '1 day');
drop trigger if exists b_rate on public.community_requests;
create trigger b_rate before insert on public.community_requests
  for each row execute function public.tg_rate_limit('3', '1 day');

-- 6b. ログイン等の未認証操作: Server Action から呼ぶ。
--     p_key は RATE_LIMIT_SECRET での HMAC なので、外部の人間が他人の
--     カウンタを狙って進めること(締め出し攻撃)はできない。
create or replace function public.consume_rate_limit(p_bucket text, p_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then return false; end if;
  return case p_bucket
    when 'login_email'   then private.consume(p_bucket, p_key, 8,  interval '15 minutes')
    when 'login_ip'      then private.consume(p_bucket, p_key, 30, interval '15 minutes')
    when 'signup_ip'     then private.consume(p_bucket, p_key, 10, interval '1 hour')
    when 'mail_email'    then private.consume(p_bucket, p_key, 4,  interval '1 hour')
    when 'mail_ip'       then private.consume(p_bucket, p_key, 15, interval '1 hour')
    when 'contact_ip'    then private.consume(p_bucket, p_key, 5,  interval '1 hour')
    else false end;
end; $$;
revoke all on function public.consume_rate_limit(text, text) from public;
grant execute on function public.consume_rate_limit(text, text) to anon, authenticated;

------------------------------------------------------------
-- 7. 年収データ: 直叩きによる異常な長文の混入を防ぐ
------------------------------------------------------------
alter table public.compensation_data drop constraint if exists comp_text_len;
alter table public.compensation_data add constraint comp_text_len check (
  char_length(coalesce(country, '')) <= 60 and char_length(coalesce(city, '')) <= 60
  and char_length(coalesce(industry, '')) <= 60 and char_length(coalesce(role, '')) <= 60
  and char_length(coalesce(total_comp_range, '')) <= 30
  and char_length(coalesce(base_salary_range, '')) <= 30
  and char_length(coalesce(monthly_rent_range, '')) <= 30
  and char_length(coalesce(visa_type, '')) <= 60
) not valid;

------------------------------------------------------------
-- 8. 管理者用 RPC を未ログインから呼べないようにする
------------------------------------------------------------
revoke all on function public.admin_stats(), public.admin_list_members(text, int, int),
  public.admin_list_threads(text, int, int), public.admin_list_comments(int, int),
  public.admin_delete_thread(uuid), public.admin_delete_comment(uuid),
  public.admin_daily_metrics(int), public.admin_export_comp() from public, anon;

------------------------------------------------------------
-- 9. 実行後の確認: 自分以外が出たら不正昇格の疑いがあります
------------------------------------------------------------
select p.id, u.email, p.is_admin, p.is_premium, p.updated_at
  from public.profiles p join auth.users u on u.id = p.id
 where p.is_admin or p.is_premium;
