-- ============================================================
-- 0018_company_anonymization.sql — 会社名を DB 側で必ず匿名化する
--
-- 実行順: 0001 → … → 0017 → このファイル。冪等です。
--
-- プライバシー設定は「実際の会社名は表示せずカテゴリに自動匿名化」と約束して
-- いるが、変換処理はどこからも呼ばれておらず実名が返っていた。画面側で
-- 変換しても API を直接叩けば実名が取れるため、RPC の戻り値で置き換える。
-- 本人の画面(自分の行を直接読む)には影響しない。
--
-- どの規則にも当たらない会社は実名を出さず「社名非公開」とする。
-- ============================================================

create or replace function public.anonymize_company(p_name text)
returns text language sql immutable set search_path = '' as $$
  select case
    when coalesce(btrim(p_name), '') = '' then ''
    when v ~* '\y(google|alphabet|meta|facebook|amazon|aws|apple|microsoft|netflix|nvidia|openai|anthropic)\y' or v ~ '(グーグル|アマゾン|アップル|マイクロソフト|メタ)' then '外資系 Big Tech'
    when v ~* '\y(shopee|sea group|garena|grab|gojek|goto|lazada|tokopedia|traveloka|carousell|ninja van|tiktok|bytedance)\y' or v ~ '(ショッピー|グラブ)' then 'アジア系テック'
    when v ~* '\y(mckinsey|bcg|boston consulting|bain|deloitte|accenture|pwc|ey|kpmg|ibm)\y' or v ~ '(マッキンゼー|デロイト|アクセンチュア|ボストン.?コンサルティング)' then 'コンサルティング'
    when v ~* '\y(mitsubishi corp|mitsubishi corporation|mitsui|sumitomo corp|itochu|marubeni|sojitz|toyota tsusho)\y' or v ~ '(三菱商事|三井物産|住友商事|伊藤忠|丸紅|双日|豊田通商)' then '総合商社'
    when v ~* '\y(sony|toyota|honda|panasonic|hitachi|nintendo|nec|fujitsu|toshiba|nissan|mazda|subaru|denso|canon)\y' or v ~ '(ソニー|トヨタ|ホンダ|本田技研|パナソニック|日立|任天堂|日本電気|富士通|東芝|日産|マツダ|スバル|デンソー|キヤノン)' then '日系大手メーカー'
    when v ~* '\y(goldman|goldman sachs|morgan stanley|jp ?morgan|jpm|ubs|barclays|hsbc|citi|citibank|nomura|daiwa|mizuho|smbc|mufg|dbs|ocbc|uob)\y' or v ~ '(ゴールドマン|野村|大和証券|みずほ|三井住友|三菱UFJ|銀行|証券)' then '金融機関'
    when v ~* '\y(p&g|procter|procter ?& ?gamble|unilever|nestle|colgate|kao|shiseido|loreal|l''oreal|lion)\y' or v ~ '(ユニ.?リーバ|ネスレ|花王|資生堂|ロレアル|ライオン)' then '消費財メーカー'
    when v ~* '\y(rakuten|mercari|line|ly corporation|smartnews|recruit|dena|cyberagent|gree|gmo|sansan|freee|money forward|visional)\y' or v ~ '(楽天|メルカリ|リクルート|サイバーエージェント|マネーフォワード|ヤフー)' then '日系テック'
    when v ~* '\y(salesforce|workday|servicenow|atlassian|stripe|datadog|snowflake|databricks|oracle|sap|adobe)\y' or v ~ '(セールスフォース|オラクル)' then '外資系 SaaS'
    when v ~* '\y(takeda|astellas|daiichi sankyo|eisai|pfizer|merck|msd|roche|novartis|gsk|abbvie)\y' or v ~ '(武田薬品|アステラス|第一三共|エーザイ|ファイザー|中外製薬|製薬)' then '製薬'
    when v ~ '(株式会社|（株）|\(株\)|有限会社|合同会社)' then '日系企業'
    else '社名非公開'
  end
  from (select btrim(p_name) as v) t;
$$;

-- 0007 からの変更点: career の company を匿名化 / 常に「ambiguous column」で
-- 失敗し他会員のプロフィールが一切開けなかった不具合を修正
create or replace function public.fetch_public_profile(p_id uuid)
returns table (
  id                   uuid,
  display_name         text,
  age                  int,
  bio                  text,
  from_country         text,
  from_city            text,
  to_country           text,
  to_city              text,
  industry             text,
  role                 text,
  tenure               text,
  visa                 text,
  salary               text,
  tech_skills          text[],
  business_skills      text[],
  goal_country         text,
  goal_industry        text,
  goal_role            text,
  goal_salary          text,
  cc_topics            text,
  career               jsonb,
  visibility_settings  jsonb,
  onboarded_at         timestamptz
)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v        jsonb;
  show_co  boolean;
  show_sal boolean;
  show_sk  boolean;
  show_vs  boolean;
begin
  -- 列名を修飾しないと RETURNS TABLE の同名列と衝突して必ずエラーになる
  select coalesce(pr.visibility_settings, '{}'::jsonb) into v
    from public.profiles pr where pr.id = p_id;
  if v is null then
    return; -- not found
  end if;
  show_co  := coalesce((v->>'show_companies')::boolean, false);
  show_sal := coalesce((v->>'show_salary')::boolean,    false);
  show_sk  := coalesce((v->>'show_skills')::boolean,    true);
  show_vs  := coalesce((v->>'show_visa')::boolean,      false);

  return query
  select
    p.id,
    p.display_name,
    p.age,
    p.bio,
    p.from_country,
    p.from_city,
    p.to_country,
    p.to_city,
    p.industry,
    p.role,
    p.tenure,
    case when show_vs  then p.visa            else null end,
    case when show_sal then p.salary          else null end,
    case when show_sk  then coalesce(p.tech_skills,     '{}') else '{}'::text[] end,
    case when show_sk  then coalesce(p.business_skills, '{}') else '{}'::text[] end,
    p.goal_country,
    p.goal_industry,
    p.goal_role,
    case when show_sal then p.goal_salary     else null end,
    p.cc_topics,
    -- career(jsonb): ステップごとに company / salary を gate
    case
      when p.career is null or jsonb_typeof(p.career) <> 'array' then '[]'::jsonb
      else coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id',           step->>'id',
            'country',      step->>'country',
            'company',      case when show_co  then public.anonymize_company(step->>'company') else '' end,
            'industry',     step->>'industry',
            'role',         step->>'role',
            'salary',       case when show_sal then step->>'salary'  else '' end,
            'startYear',    step->>'startYear',
            'startMonth',   step->>'startMonth',
            'endYear',      step->>'endYear',
            'endMonth',     step->>'endMonth',
            'achievements', step->>'achievements',
            'current',      coalesce((step->>'current')::boolean, false)
          )
        )
        from jsonb_array_elements(p.career) as step
      ), '[]'::jsonb)
    end,
    p.visibility_settings,
    p.onboarded_at
  from public.profiles p
  where p.id = p_id
    and p.display_name is not null
    and trim(p.display_name) <> '';
end;
$$;

-- 0009 と同じ内容。companies の集約だけを匿名化に変更
create or replace function public.fetch_member_directory(
  p_limit  int default 100,
  p_offset int default 0
)
returns table (
  id                   uuid,
  display_name         text,
  age                  int,
  bio                  text,
  from_country         text,
  from_city            text,
  to_country           text,
  to_city              text,
  industry             text,
  role                 text,
  tenure               text,
  companies            text,
  allow_coffee_chat    boolean,
  onboarded_at         timestamptz,
  level                int
)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  return query
  with rows as (
    select
      p.id, p.display_name, p.age, p.bio,
      p.from_country, p.from_city, p.to_country, p.to_city,
      p.industry, p.role, p.tenure,
      coalesce(p.visibility_settings, '{}'::jsonb) as vs,
      p.career, p.updated_at, p.onboarded_at
    from public.profiles p
    where p.display_name is not null
      and trim(p.display_name) <> ''
      and p.id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    order by p.updated_at desc
    limit greatest(0, least(coalesce(p_limit, 100), 200))
    offset greatest(0, coalesce(p_offset, 0))
  )
  select
    r.id, r.display_name, r.age, r.bio,
    r.from_country, r.from_city, r.to_country, r.to_city,
    r.industry, r.role, r.tenure,
    case
      when coalesce((r.vs->>'show_companies')::boolean, false) = false then '—'
      when r.career is null or jsonb_typeof(r.career) <> 'array' then '—'
      else coalesce((
        select string_agg(public.anonymize_company(step->>'company'), ' → ' order by
          coalesce(nullif(step->>'startYear',''),'0')::int * 100 +
          coalesce(nullif(step->>'startMonth',''),'0')::int)
        from jsonb_array_elements(r.career) as step
        where coalesce(trim(step->>'company'), '') <> ''
      ), '—')
    end,
    coalesce((r.vs->>'allow_coffee_chat')::boolean, true),
    r.onboarded_at,
    -- Career level: max distinct count across country / industry / company / role.
    -- Empty / non-array career → 1 (matches the client lib/profile/level.ts default).
    case
      when r.career is null or jsonb_typeof(r.career) <> 'array' then 1
      else greatest(
        1,
        coalesce((
          select count(distinct lower(trim(step->>'country')))
          from jsonb_array_elements(r.career) as step
          where coalesce(trim(step->>'country'), '') <> ''
        )::int, 0),
        coalesce((
          select count(distinct lower(trim(step->>'industry')))
          from jsonb_array_elements(r.career) as step
          where coalesce(trim(step->>'industry'), '') <> ''
        )::int, 0),
        coalesce((
          select count(distinct lower(trim(step->>'company')))
          from jsonb_array_elements(r.career) as step
          where coalesce(trim(step->>'company'), '') <> ''
        )::int, 0),
        coalesce((
          select count(distinct lower(trim(step->>'role')))
          from jsonb_array_elements(r.career) as step
          where coalesce(trim(step->>'role'), '') <> ''
        )::int, 0)
      )
    end
  from rows r;
end;
$$;
