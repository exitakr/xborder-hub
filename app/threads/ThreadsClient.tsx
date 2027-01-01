"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppFooter } from "@/components/site/AppFooter";
import { AppTopBar } from "@/components/site/AppTopBar";
import { BottomNavMobile } from "@/components/site/BottomNavMobile";
import { DeleteSampleButton } from "@/components/site/DeleteSampleButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";
import { requestCommunityAction } from "@/lib/communities/actions";
import { dismissSample } from "@/lib/samples/actions";
import { useThreadReadState } from "@/lib/threads/readState";
import { DailyQuestion } from "./DailyQuestion";
import {
  CATEGORIES,
  COUNTRIES,
  INDUSTRIES,
  LABELS,
  ROLES,
  THREADS,
  type Thread,
} from "./data";

type CommunityChip = {
  id: string;
  kind: "country" | "industry" | "role";
  label: string;
};
type Tab = "new" | "popular" | "joined";
type FilterKey = "country" | "industry" | "role" | "category";
type Filters = Record<FilterKey, string>;

const TABS: { id: Tab; label: string }[] = [
  { id: "new", label: "新着" },
  { id: "popular", label: "話題" },
  { id: "joined", label: "参加中" },
];
const FILTERS: {
  key: FilterKey;
  label: string;
  options: ReadonlyArray<{ readonly v: string; readonly label: string }>;
}[] = [
  { key: "country", label: "国", options: COUNTRIES },
  { key: "industry", label: "業界", options: INDUSTRIES },
  { key: "role", label: "職種", options: ROLES },
  { key: "category", label: "カテゴリ", options: CATEGORIES },
];
const NO_FILTERS: Filters = { country: "", industry: "", role: "", category: "" };
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const matches = (t: Thread, f: Filters) =>
  FILTERS.every(({ key }) => !f[key] || t[key] === f[key]);

export function ThreadsClient({
  isLoggedIn = false,
  dbThreads = [],
  joinedIds = [],
  isAdmin = false,
  dismissedKeys = [],
  communities = [],
}: {
  isLoggedIn?: boolean;
  dbThreads?: Thread[];
  joinedIds?: string[];
  isAdmin?: boolean;
  dismissedKeys?: string[];
  communities?: CommunityChip[];
} = {}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("new");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [, startDismiss] = useTransition();
  const readState = useThreadReadState();

  const source = useMemo(() => {
    const dismissed = new Set(dismissedKeys);
    const dbIds = new Set(dbThreads.map((t) => t.id));
    return [...dbThreads, ...THREADS.filter((s) => !dbIds.has(s.id))].filter(
      (t) => !dismissed.has(`thread:${t.id}`),
    );
  }, [dbThreads, dismissedKeys]);

  const inTab = useMemo(() => {
    if (tab === "joined") {
      const joined = new Set(joinedIds);
      return source.filter((t) => joined.has(t.id));
    }
    if (tab === "popular") {
      // 実際の投稿を先に、反応の多い順。見本の数字は順位に使わない
      const score = (t: Thread) =>
        UUID_RE.test(t.id) ? t.ups + t.replies * 2 : -1;
      return [...source].sort((a, b) => score(b) - score(a));
    }
    return source;
  }, [source, tab, joinedIds]);

  const visible = useMemo(
    () => inTab.filter((t) => matches(t, filters)),
    [inTab, filters],
  );

  const activeFilters = FILTERS.filter(({ key }) => filters[key]);

  // 0 件のとき、外すと見つかる条件を具体的に案内する
  const relax = useMemo(
    () =>
      visible.length > 0
        ? null
        : (FILTERS.filter(({ key }) => filters[key])
            .map((f) => ({
              ...f,
              n: inTab.filter((t) => matches(t, { ...filters, [f.key]: "" }))
                .length,
            }))
            .filter((f) => f.n > 0)
            .sort((a, b) => b.n - a.n)[0] ?? null),
    [visible, filters, inTab],
  );

  function setFilter(key: FilterKey, v: string) {
    setFilters((f) => ({ ...f, [key]: v }));
  }
  function openApply() {
    if (isLoggedIn) setApplyOpen(true);
    else router.push(`/login?next=${encodeURIComponent("/threads")}`);
  }
  function hideSample(id: string) {
    startDismiss(async () => {
      await dismissSample(`thread:${id}`);
      router.refresh();
    });
  }

  return (
    <>
      <AppTopBar active="threads" />

      <main className="container-app">
        <div className="app-grid">
          <div className="app-grid-main">
            <h1 className="sr-only">みんなのスレッド</h1>
            <div className="flex items-center gap-6 pt-3">
              <div role="tablist" aria-label="並び順" className="flex gap-6">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`py-2.5 text-[15px] border-b-2 ${
                      tab === t.id
                        ? "border-accent font-bold text-ink"
                        : "border-transparent text-ink-soft"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-expanded={filterOpen}
                aria-controls="thread-filters"
                onClick={() => setFilterOpen((v) => !v)}
                className="ml-auto py-2.5 text-[15px] text-accent"
              >
                絞り込み
                {activeFilters.length > 0 && `（${activeFilters.length}）`}
              </button>
            </div>

            {filterOpen && (
              <div
                id="thread-filters"
                className="grid grid-cols-2 lg:grid-cols-4 gap-3 py-4 border-t border-ink/15"
              >
                {FILTERS.map((f) => (
                  <label key={f.key} className="block">
                    <span className="block text-[13px] text-ink-soft mb-1">
                      {f.label}
                    </span>
                    <select
                      value={filters[f.key]}
                      onChange={(e) => setFilter(f.key, e.target.value)}
                      className="filter-select"
                    >
                      <option value="">すべて</option>
                      {f.options.map((o) => (
                        <option key={o.v} value={o.v}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 border-t border-ink/15 text-[14px]">
                <span className="text-ink-soft">{visible.length}件</span>
                {activeFilters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key, "")}
                    aria-label={`${f.label}の条件を外す`}
                    className="py-1 text-ink"
                  >
                    {f.options.find((o) => o.v === filters[f.key])?.label}
                    <span aria-hidden className="ml-1 text-ink-soft">
                      ×
                    </span>
                  </button>
                ))}
              </div>
            )}

            {tab === "new" && activeFilters.length === 0 && <DailyQuestion />}

            {visible.length === 0 ? (
              tab === "joined" && inTab.length === 0 ? (
                <EmptyState
                  title={
                    isLoggedIn
                      ? "参加中のスレッドはまだありません"
                      : "ログインすると、参加中のスレッドが並びます"
                  }
                  body="投稿したり返信したりしたスレッドがここに集まり、新しい返信があると印が付きます。"
                >
                  {isLoggedIn ? (
                    <button type="button" onClick={() => setTab("new")}>
                      新着から探す
                    </button>
                  ) : (
                    <Link href="/login?next=%2Fthreads">ログインする</Link>
                  )}
                </EmptyState>
              ) : (
                <EmptyState
                  title="この条件のスレッドはまだありません"
                  body={
                    relax
                      ? `「${relax.label}」の条件を外すと${relax.n}件見つかります。同じ疑問を持つ人のために、最初の質問を残すこともできます。`
                      : "同じ疑問を持つ人のために、最初の質問を残してみませんか。"
                  }
                >
                  {relax && (
                    <button
                      type="button"
                      onClick={() => setFilter(relax.key, "")}
                    >
                      {relax.label}の条件を外す
                    </button>
                  )}
                  <Link href="/thread/new">質問を書く</Link>
                </EmptyState>
              )
            ) : (
              <ul>
                {visible.map((t) => (
                  <ThreadRow
                    key={t.id}
                    t={t}
                    {...readState(t)}
                    onHide={isAdmin ? () => hideSample(t.id) : undefined}
                  />
                ))}
              </ul>
            )}
          </div>

          <aside className="app-grid-side hidden lg:block pt-6 text-[15px]">
            {communities.length > 0 && (
              <>
                <h2 className="font-bold text-ink mb-2">コミュニティ</h2>
                <ul className="text-ink-soft space-y-1 mb-3">
                  {communities.map((c) => (
                    <li key={c.id}>{c.label}</li>
                  ))}
                </ul>
              </>
            )}
            <button type="button" onClick={openApply} className="text-accent">
              コミュニティを申請する
            </button>
            <div className="mt-8 pt-6 border-t border-ink/15 space-y-2">
              <Link href="/check" className="block text-accent">
                海外転職の準備度を1分で診断する
              </Link>
              <Link href="/salaries" className="block text-accent">
                匿名の年収データを見る
              </Link>
            </div>
          </aside>
        </div>

        <p className="lg:hidden border-t border-ink/15 pt-5 text-[15px]">
          <button type="button" onClick={openApply} className="text-accent">
            コミュニティを申請する
          </button>
        </p>
      </main>

      <AppFooter />
      <BottomNavMobile active="threads" />
      <CommunityRequestSheet
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
      />
    </>
  );
}

function ThreadRow({
  t,
  unread,
  newReplies,
  onHide,
}: {
  t: Thread;
  unread: boolean;
  newReplies: number;
  onHide?: () => void;
}) {
  const sample = !UUID_RE.test(t.id);
  const meta = [
    LABELS.countries[t.country] ?? t.country,
    LABELS.roles[t.role] ?? t.role,
    LABELS.categories[t.category] ?? t.category,
    sample ? null : t.posted,
  ].filter(Boolean);

  return (
    <li className="relative">
      <Link href={`/thread?id=${t.id}`} className="thread-row">
        <h2
          className={`text-[17px] leading-[1.6] text-ink ${unread ? "font-bold" : ""}`}
        >
          {unread && <span className="unread-dot" role="img" aria-label="未読" />}
          {t.title}
        </h2>
        <p className="text-[15px] leading-[1.7] text-ink-soft line-clamp-2 mt-1">
          {t.body}
        </p>
        <p className="text-[13px] text-ink-soft mt-2 flex flex-wrap gap-x-3">
          <span>{meta.join("・")}</span>
          {sample ? (
            <span>見本</span>
          ) : (
            <>
              <span className={newReplies > 0 ? "text-accent font-bold" : ""}>
                返信 {t.replies}
                {newReplies > 0 && `（新着 ${newReplies}）`}
              </span>
              {t.ups > 0 && <span>参考になった {t.ups}</span>}
            </>
          )}
        </p>
      </Link>
      {sample && onHide && <DeleteSampleButton onClick={onHide} />}
    </li>
  );
}

function CommunityRequestSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [kind, setKind] = useState("country");
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await requestCommunityAction({
        kind,
        name,
        description: desc,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName("");
      setDesc("");
      onClose();
      toast("申請を受け付けました。結果は通知でお知らせします");
    });
  }

  return (
    <>
      <div className={`modal-overlay ${open ? "open" : ""}`} onClick={onClose} />
      <div className={`modal-sheet ${open ? "open" : ""}`}>
        <div className="px-5 lg:px-7 pt-4 pb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[20px] text-ink">
              コミュニティを申請
            </h2>
            <button type="button" onClick={onClose} className="p-2 text-ink-soft">
              閉じる
            </button>
          </div>
          <p className="text-[15px] text-ink-soft mb-5">
            運営が確認して開設します。似た名前のコミュニティがある場合は、統合をご案内することがあります。
          </p>
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="label">種別</span>
              <select
                className="filter-select"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="country">国</option>
                <option value="industry">業界</option>
                <option value="role">職種</option>
              </select>
            </label>
            <label className="block">
              <span className="label">名称（必須）</span>
              <input
                type="text"
                required
                maxLength={80}
                className="field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: India、GameDev、Researcher"
              />
            </label>
            <label className="block">
              <span className="label">説明</span>
              <textarea
                className="field"
                rows={3}
                maxLength={500}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="どんな人が集まる場所か、ひとことで"
              />
            </label>
            {error && <p className="text-[14px] form-error">{error}</p>}
            <button
              type="submit"
              disabled={pending}
              className="btn-primary w-full disabled:opacity-50"
            >
              {pending ? "送信中…" : "申請を送る"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
