"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppTopBar } from "@/components/site/AppTopBar";
import { BottomNavMobile } from "@/components/site/BottomNavMobile";
import { initials, useProfile, type Profile } from "@/lib/profile/store";
import { LevelBadge } from "@/components/profile/LevelBadge";
import { careerLevel } from "@/lib/profile/level";
import { createCoffeeChatRequest } from "@/lib/coffee-chat/actions";
import { dismissSample } from "@/lib/samples/actions";
import { DeleteSampleButton } from "@/components/site/DeleteSampleButton";
import { track } from "@/lib/analytics/track";
import { INDUSTRY_OPTS, ROLE_OPTS } from "@/lib/profile/options";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";
import { GlobalMap } from "./GlobalMap";
import { COUNTRY_CITY } from "./cities";
import { SAMPLE_PEOPLE, type Person } from "./data";

/** Build a Person entry from the logged-in user's profile so they appear
 * at the top of search results alongside the sample population. */
function profileToPerson(p: Profile): Person {
  const path = p.career
    .filter((s) => s.company.trim())
    .map((s) => s.company.trim());
  const fromCity = path.length > 1 ? p.career[0]?.country ?? "—" : "—";
  const firstStep = p.career[0];
  const lastStep = p.career[p.career.length - 1];
  return {
    initials: initials(p.name, 3),
    avatarBg: "#1A4D2E",
    avatarText: "#FFFFFF",
    name: p.name,
    age: Number.parseInt(p.age, 10) || 30,
    tenure: `在 ${p.city || p.country} ${p.tenure || ""}`.trim(),
    from: firstStep?.country || "Japan",
    fromCity: fromCity || "Tokyo",
    to: p.country || lastStep?.country || "Singapore",
    toCity: p.city || p.country || "Singapore",
    industry: p.industry || lastStep?.industry || "Tech",
    role: p.role || lastStep?.role || "",
    companies: path.join(" → ") || "—",
    bio:
      p.ccAvailable && p.ccTopics
        ? p.ccTopics
        : p.bio || "プロフィール未設定",
    badge: p.ccAvailable ? "相談可" : "受付停止",
    level: careerLevel(p.career),
  };
}

const FROM_OPTIONS = [
  { value: "", label: "指定なし" },
  { value: "Japan", label: "Japan" },
  { value: "Singapore", label: "Singapore" },
  { value: "Hong Kong", label: "Hong Kong" },
  { value: "Thailand", label: "Thailand" },
  { value: "Vietnam", label: "Vietnam" },
  { value: "United States", label: "United States" },
  { value: "Indonesia", label: "Indonesia" },
  { value: "Malaysia", label: "Malaysia" },
];

const TO_OPTIONS = [
  { value: "", label: "指定なし" },
  { value: "Singapore", label: "Singapore" },
  { value: "Japan", label: "Japan" },
  { value: "Hong Kong", label: "Hong Kong" },
  { value: "Thailand", label: "Thailand" },
  { value: "Vietnam", label: "Vietnam" },
  { value: "United States", label: "United States" },
  { value: "Indonesia", label: "Indonesia" },
  { value: "Malaysia", label: "Malaysia" },
];

const INDUSTRY_OPTIONS = [
  { value: "", label: "指定なし" },
  ...INDUSTRY_OPTS.filter((o) => o.v).map((o) => ({
    value: o.v,
    label: o.label,
  })),
];

const ROLE_OPTIONS = [
  { value: "", label: "指定なし" },
  ...ROLE_OPTS.filter((o) => o.v).map((o) => ({
    value: o.v,
    label: o.label,
  })),
];

const PAGE_SIZE = 5;
const INCREMENT = 10;

type ApplyTarget = {
  /** Present for real members → the apply persists to Supabase. */
  userId?: string;
  initials: string;
  name: string;
  route: string;
  bg: string;
  fg: string;
};

type InitialFilters = {
  from?: string;
  to?: string;
  industry?: string;
  role?: string;
};

export function SearchClient({
  isLoggedIn = false,
  initial,
  dbPeople = [],
  isAdmin = false,
  dismissedKeys = [],
}: {
  isLoggedIn?: boolean;
  initial?: InitialFilters;
  dbPeople?: Person[];
  isAdmin?: boolean;
  dismissedKeys?: string[];
} = {}) {
  const router = useRouter();
  const [profile] = useProfile();
  const [from, setFrom] = useState(initial?.from ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [industry, setIndustry] = useState(initial?.industry ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);

  const [applyTarget, setApplyTarget] = useState<ApplyTarget | null>(null);
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyPending, startApply] = useTransition();

  const dismissed = useMemo(() => new Set(dismissedKeys), [dismissedKeys]);
  function hideSample(key: string) {
    void dismissSample(key).then(() => router.refresh());
  }

  // Real members first, then the signed-in user's own card, then seeded
  // sample personas so the page never looks empty. Admins can × any
  // sample to hide it for everyone (persisted in dismissed_samples).
  const allPeople = useMemo<Person[]>(() => {
    const me = profile.name.trim() ? [profileToPerson(profile)] : [];
    const samples = SAMPLE_PEOPLE.filter((p) => p.initials !== "YT")
      .map((p): Person => ({ ...p, _sampleKey: `person:${p.initials}` }))
      .filter((p) => !dismissed.has(p._sampleKey!));
    return [...dbPeople, ...me, ...samples];
  }, [profile, dbPeople, dismissed]);

  const filtered = useMemo<Person[]>(
    () =>
      allPeople.filter((p) => {
        if (from && p.from !== from) return false;
        if (to && p.to !== to) return false;
        if (industry && p.industry !== industry) return false;
        if (role && p.role !== role) return false;
        return true;
      }),
    [allPeople, from, to, industry, role],
  );

  function applyFilter<T>(setter: (v: T) => void, value: T) {
    setter(value);
    setDisplayCount(PAGE_SIZE);
    track("search_execute", { from, to, industry, role });
  }

  function reset() {
    setFrom("");
    setTo("");
    setIndustry("");
    setRole("");
    setDisplayCount(PAGE_SIZE);
  }

  function openApply(p: Person) {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent("/search")}`);
      return;
    }
    setApplyTarget({
      userId: p.userId,
      initials: p.initials,
      name: p.name,
      route: `${p.fromCity}→${p.toCity}`,
      bg: p.avatarBg,
      fg: p.avatarText,
    });
    setMessage("");
    setDate("");
    setApplyError(null);
  }

  function closeApply() {
    setApplyTarget(null);
    setApplyError(null);
  }

  function submitApply() {
    const trimmed = message.trim();
    if (!trimmed) {
      setApplyError("話を聞きたい内容を入力してください");
      return;
    }

    if (!applyTarget?.userId) return;

    setApplyError(null);
    const toUserId = applyTarget.userId;
    startApply(async () => {
      const res = await createCoffeeChatRequest({
        toUserId,
        message: trimmed,
        preferredWhen: date,
      });
      if (res.ok) {
        track("cc_request");
        closeApply();
        toast("申請を送りました。返信は通知でお知らせします");
      } else {
        setApplyError(res.error);
      }
    });
  }

  const shown = filtered.slice(0, displayCount);

  // 線を引くのは実在の会員だけ。見本の人物は数えない
  const routes = useMemo(() => {
    const seen = new Map<string, { from: string; to: string }>();
    for (const p of dbPeople) {
      const a = COUNTRY_CITY[p.from];
      const b = COUNTRY_CITY[p.to];
      if (a && b && a !== b) seen.set(`${a}-${b}`, { from: a, to: b });
    }
    return [...seen.values()];
  }, [dbPeople]);
  const highlighted = useMemo(() => {
    const a = COUNTRY_CITY[from];
    const b = COUNTRY_CITY[to];
    return a && b && a !== b ? { from: a, to: b } : null;
  }, [from, to]);

  return (
    <>
      <AppTopBar active="search" />

      <main className="container-app pt-6 pb-28 lg:pb-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-bold text-[22px] lg:text-[26px] leading-[1.5] text-ink">
            先に行った人を探す
          </h1>
          <p className="text-[15px] text-ink-soft mt-1">
            移動前と移動後の国を選ぶと、同じ経路を歩いた人が見つかります。
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
            <Filter
              label="移動前の国"
              value={from}
              options={FROM_OPTIONS}
              onChange={(v) => applyFilter(setFrom, v)}
            />
            <Filter
              label="移動後の国"
              value={to}
              options={TO_OPTIONS}
              onChange={(v) => applyFilter(setTo, v)}
            />
            <Filter
              label="業界"
              value={industry}
              options={INDUSTRY_OPTIONS}
              onChange={(v) => applyFilter(setIndustry, v)}
            />
            <Filter
              label="職種"
              value={role}
              options={ROLE_OPTIONS}
              onChange={(v) => applyFilter(setRole, v)}
            />
          </div>

          <div className="mt-5 -mx-5 lg:mx-0">
            <GlobalMap routes={routes} highlightedFlow={highlighted} />
          </div>

          <div className="flex items-baseline justify-between py-3">
            <h2 className="text-[15px] font-bold text-ink">
              会員 {filtered.filter((p) => !p._sampleKey).length}人
            </h2>
            {(from || to || industry || role) && (
              <button
                type="button"
                onClick={reset}
                className="py-1 text-[15px] text-accent"
              >
                条件をすべて外す
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="この経路の経験者はまだいません"
              body="条件を減らすか、スレッドで経験者に呼びかけてみてください。"
            >
              <button type="button" onClick={reset}>
                条件をすべて外す
              </button>
              <Link href="/thread/new">スレッドで聞く</Link>
            </EmptyState>
          ) : (
            <ul>
              {shown.map((p) => (
                <PersonRow
                  key={p.userId ?? p._sampleKey ?? "me"}
                  p={p}
                  onApply={() => openApply(p)}
                  onHide={
                    isAdmin && p._sampleKey
                      ? () => hideSample(p._sampleKey!)
                      : undefined
                  }
                />
              ))}
            </ul>
          )}

          {filtered.length > displayCount && (
            <button
              type="button"
              onClick={() => setDisplayCount((c) => c + INCREMENT)}
              className="btn-secondary w-full mt-2"
            >
              もっと見る
            </button>
          )}
        </div>
      </main>

      {/* Apply modal */}
      <div
        className={`modal-overlay ${applyTarget ? "open" : ""}`}
        onClick={closeApply}
      />
      <div className={`modal-sheet ${applyTarget ? "open" : ""}`}>
        <div className="px-5 pt-2">
          <div className="w-10 h-1 bg-ink/20 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[12px] text-ink-faint font-bold">
                Coffee Chat申請
              </p>
              <h3 className="display font-bold text-[20px] text-ink mt-1">
                話を聞きたい
              </h3>
            </div>
            <button
              type="button"
              onClick={closeApply}
              className="w-8 h-8 rounded-full bg-paper border border-ink/15 flex items-center justify-center text-ink"
              aria-label="閉じる"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="bg-paper border border-ink/15 rounded-xl p-3 mb-4 flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-full font-bold flex items-center justify-center text-sm border border-ink/15 flex-shrink-0"
              style={{
                background: applyTarget?.bg ?? "#1A4D2E",
                color: applyTarget?.fg ?? "#FFFFFF",
              }}
            >
              {applyTarget?.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[16px] text-ink">
                {applyTarget?.name}
              </p>
              <p className="text-[13px] text-ink-soft">{applyTarget?.route}</p>
            </div>
          </div>

          <div className="space-y-4 pb-6">
            <div>
              <label className="label" htmlFor="apply-message">
                話を聞きたい内容 *
              </label>
              <textarea
                id="apply-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="field"
                rows={5}
                placeholder="例: SG現地Tech企業への転職活動の進め方について、面接対策と給与交渉のコツを伺いたいです。"
                maxLength={500}
              />
              <p className="text-[12px] text-ink-faint mt-1 text-right">
                {message.length} / 500
              </p>
            </div>

            <div>
              <label className="label" htmlFor="apply-date">
                希望日時(任意)
              </label>
              <input
                id="apply-date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                type="text"
                className="field"
                placeholder="例: 平日夜 / 週末午後"
              />
            </div>

            <div className="bg-paper border border-ink/15 rounded-xl p-3">
              <p className="text-[13px] font-bold text-ink mb-1">申請の流れ</p>
              <ol className="text-[13px] text-ink-soft space-y-0.5 pl-4 list-decimal">
                <li>相手が内容を確認</li>
                <li>承認されたらトークルームが開きます</li>
                <li>日時を決めて実施</li>
              </ol>
            </div>
          </div>

          {applyError && (
            <p className="text-[13px] font-bold form-error mb-2">
              {applyError}
            </p>
          )}
          <button
            type="button"
            onClick={submitApply}
            disabled={applyPending}
            className="btn-primary w-full mb-4 disabled:opacity-50"
          >
            {applyPending ? "送信中…" : "申請を送る"}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
            </svg>
          </button>
        </div>
      </div>

      <BottomNavMobile active="search" />
    </>
  );
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="block text-[13px] text-ink-soft mb-1">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="filter-select"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function PersonRow({
  p,
  onApply,
  onHide,
}: {
  p: Person;
  onApply: () => void;
  onHide?: () => void;
}) {
  const sample = !!p._sampleKey;
  const me = !p.userId && !sample;
  const open = p.badge.includes("相談可");
  return (
    <li className="relative border-t border-ink/15 py-5">
      {onHide && <DeleteSampleButton onClick={onHide} />}
      <p className="text-[17px] leading-[1.6] font-bold text-ink">
        {p.fromCity} → {p.toCity}
      </p>
      <p className="text-[15px] text-ink mt-0.5">
        {[p.role, p.industry].filter((v) => v && v !== "—").join("・")}
      </p>
      {p.companies !== "—" && (
        <p className="text-[14px] text-ink-soft">{p.companies}</p>
      )}
      <p className="text-[15px] leading-[1.7] text-ink mt-2 line-clamp-3">
        {p.bio}
      </p>
      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-2 text-[13px] text-ink-soft">
        <span>{p.name}</span>
        <LevelBadge level={p.level} size="sm" />
        {sample && <span>見本</span>}
        {me && <span>あなた</span>}
        {!sample && !open && <span>相談の受付停止中</span>}
        {!sample && (
          <span className="ml-auto flex gap-5 text-[15px]">
            <Link
              href={p.userId ? `/profile/${p.userId}` : "/profile"}
              className="py-1 text-accent"
            >
              経歴を見る
            </Link>
            {p.userId && open && (
              <button
                type="button"
                onClick={onApply}
                className="py-1 font-bold text-accent"
              >
                話を聞く
              </button>
            )}
          </span>
        )}
      </div>
    </li>
  );
}
