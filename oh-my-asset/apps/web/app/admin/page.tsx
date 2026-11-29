import Link from "next/link";
import type { Metadata } from "next";
import { formatMoney, getDict } from "@oma/core";
import { requireProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { RefreshPricesButton } from "./RefreshPricesButton";
import { markContactHandled } from "./actions";
import { EmailHealth, type EmailHealthRow } from "./EmailHealth";
import { PendingItems, type PendingItem } from "./PendingItems";
import { PriceAudit, type PriceAuditRow } from "./PriceAudit";
import { DuplicateItems, type DuplicateGroup } from "./DuplicateItems";
import { DeleteUserButton } from "./DeleteUserButton";

export const metadata: Metadata = { title: "Admin" };

interface Kpis {
  users_total: number;
  users_new_7d: number;
  users_new_30d: number;
  users_prev_30d: number;
  active_7d: number;
  active_30d: number;
  users_with_holdings: number;
  holdings_total: number;
  transactions_total: number;
  transactions_30d: number;
  tracked_value_jpy: number;
  items_total: number;
  items_priced: number;
  items_user_added: number;
  price_reports_total: number;
  self_reported_total: number;
  snapshots_total: number;
  last_price_refresh: string | null;
  contact_open: number;
}

interface Member {
  user_id: string;
  email: string | null;
  display_name: string | null;
  locale: string | null;
  base_currency: string | null;
  created_at: string;
  last_activity: string | null;
  confirmed: boolean;
  unlimited: boolean;
  holdings_count: number;
  transactions_count: number;
  tracked_value_jpy: number;
  cost_jpy: number;
  categories: string | null;
}

interface TopItem {
  item_id: string;
  name: string;
  category: string;
  holders: number;
  current_price: number | null;
  currency: string | null;
  confidence: string | null;
  /** Migration 0026 — absent on a database that has not run it yet. */
  source_type?: string | null;
  search_query?: string | null;
  /** Opens the same search on the source's own site. The double-check. */
  source_url?: string | null;
  price_updated_at?: string | null;
  user_added?: boolean;
}

interface PlanKpis {
  paid_total: number;
  paid_30d: number;
  at_limit: number;
  near_limit: number;
}

interface Message {
  id: string;
  user_id: string | null;
  email: string;
  subject: string;
  body: string;
  locale: string;
  handled: boolean;
  created_at: string;
}

export default async function AdminPage() {
  const profile = await requireProfile();
  const t = getDict(profile.locale);

  // Every function below re-checks is_admin() in the database. This decides
  // what to render; it is not the access control.
  if (!profile.isAdmin) {
    return <p className="py-16 text-center text-sm text-muted">{t.adForbidden}</p>;
  }

  const supabase = await createClient();
  const [kpiRes, memberRes, messageRes, planRes, emailRes, topRes, pendingRes, auditRes, levelRes, dupRes, revRes, histRes, auditLogRes] =
    await Promise.all([
    supabase.rpc("admin_kpis"),
    supabase.rpc("admin_user_portfolios", { p_limit: 500 }),
    supabase.rpc("admin_contact_messages", { p_limit: 100 }),
    supabase.rpc("admin_plan_kpis"),
    supabase.rpc("admin_email_health"),
    supabase.rpc("admin_top_items", { p_limit: 30 }),
    supabase.rpc("admin_pending_items", { p_limit: 200 }),
    supabase.rpc("admin_price_audit", { p_limit: 100 }),
    supabase.rpc("admin_level_distribution"),
    supabase.rpc("admin_duplicate_items"),
    supabase.rpc("admin_revenue_summary", { p_months: 12 }),
    supabase.rpc("admin_metrics_history", { p_days: 90 }),
    supabase.rpc("admin_audit_log", { p_limit: 50 }),
  ]);

  const k = (Array.isArray(kpiRes.data) ? kpiRes.data[0] : null) as Kpis | null;
  const members = (memberRes.data ?? []) as Member[];
  const messages = (messageRes.data ?? []) as Message[];
  // Added by migration 0015. Absent rather than fatal on an older database, so
  // a deployment that has not run it yet still gets the rest of the dashboard.
  const plans = (Array.isArray(planRes.data) ? planRes.data[0] : null) as PlanKpis | null;
  // Migration 0016. Absent on an older database rather than fatal.
  const emailHealth = (
    Array.isArray(emailRes.data) ? emailRes.data[0] : null
  ) as EmailHealthRow | null;
  const topItems = (topRes.data ?? []) as TopItem[];
  // Migration 0019. Absent on a database that has not run it yet.
  const pending = (pendingRes.data ?? []) as PendingItem[];
  // Migration 0023. Absent on a database that has not run it yet, which is why
  // the panel below is rendered only when the call actually succeeded.
  const priceAudit = (auditRes.data ?? []) as PriceAuditRow[];
  // Migration 0025. Whether anyone ever gets past level 1 is the difference
  // between "the ladder works" and "the ladder is decoration", and it is not
  // knowable from any other number on this page.
  const levels = (levelRes.data ?? []) as { level: number; members: number }[];
  // Migration 0026. Absent on a database that has not run it yet.
  const duplicates = (dupRes.data ?? []) as DuplicateGroup[];
  // Migration 0028. Absent on a database that has not run it yet.
  const revenue = (revRes.data ?? []) as Array<{
    month: string;
    charges: number;
    refunds: number;
    gross: number;
    fees: number;
    net: number;
    currency: string;
  }>;
  // Migration 0029. Absent on a database that has not run it yet.
  const auditLog = (auditLogRes.data ?? []) as Array<{
    id: string;
    actor_email: string | null;
    action: string;
    subject: string | null;
    detail: string | null;
    created_at: string;
  }>;
  const history = (histRes.data ?? []) as Array<{
    day: string;
    users_total: number;
    active_30d: number;
    paying_total: number;
    mrr_jpy: number;
  }>;

  /*
   * Why the dashboard is empty, in the dashboard.
   *
   * "Please try again shortly" is the wrong thing to tell the one person who
   * can actually fix this. The overwhelmingly likely cause is that migration
   * 0011 has not been run, in which case these functions do not exist at all —
   * and the Postgres error says so precisely. This surface is already behind
   * an is_admin check that the functions themselves repeat, so the message is
   * only ever shown to the operator.
   */
  const failure =
    kpiRes.error?.message ?? memberRes.error?.message ?? messageRes.error?.message ?? null;

  // Month-on-month signup growth. Null rather than 0% when the comparison
  // period is empty: "no prior month" and "no growth" are different claims.
  const growth =
    k && k.users_prev_30d > 0 ? (k.users_new_30d - k.users_prev_30d) / k.users_prev_30d : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.adDashTitle}</h1>
          <p className="mt-1 text-sm text-muted">{t.adDashLead}</p>
        </div>
        <Link href="/admin/prices" className="btn-secondary shrink-0">
          {t.adTitle}
        </Link>
      </div>

      {!k ? (
        <section className="card border-loss/40 p-5">
          <h2 className="text-sm font-semibold text-loss">{t.adSetupTitle}</h2>
          <p className="mt-2 text-sm text-muted">{t.adSetupBody}</p>
          {failure && (
            <pre className="mt-3 overflow-x-auto rounded-lg bg-canvas p-3 text-xs text-muted">
              {failure}
            </pre>
          )}
        </section>
      ) : (
        <>
          <section className="card p-5">
            <h2 className="text-sm font-semibold">{t.adKpiUsers}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Kpi label={t.adKpiTotalUsers} value={k.users_total} />
              <Kpi label={t.adKpiNew7} value={k.users_new_7d} />
              <Kpi label={t.adKpiNew30} value={k.users_new_30d} />
              <Kpi
                label={t.adKpiGrowth}
                value={growth === null ? "—" : `${growth >= 0 ? "+" : ""}${(growth * 100).toFixed(0)}%`}
                tone={growth === null ? "" : growth >= 0 ? "text-gain" : "text-loss"}
              />
              <Kpi label={t.adKpiActive7} value={k.active_7d} />
              <Kpi label={t.adKpiActive30} value={k.active_30d} />
              <Kpi label={t.adKpiWithHoldings} value={k.users_with_holdings} />
              <Kpi
                label={t.adKpiActivation}
                value={
                  k.users_total > 0
                    ? `${((k.users_with_holdings / k.users_total) * 100).toFixed(0)}%`
                    : "—"
                }
              />
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold">{t.adKpiEngagement}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Kpi label={t.adKpiHoldings} value={k.holdings_total} />
              <Kpi label={t.adKpiTx} value={k.transactions_total} />
              <Kpi label={t.adKpiTx30} value={k.transactions_30d} />
              <Kpi
                label={t.adKpiTracked}
                value={formatMoney(Number(k.tracked_value_jpy), "JPY", profile.locale)}
              />
              <Kpi label={t.adKpiCommunity} value={k.price_reports_total} />
              <Kpi label={t.adKpiSelfReported} value={k.self_reported_total} />
              <Kpi label={t.adKpiUserItems} value={k.items_user_added} />
              <Kpi label={t.adKpiOpenContact} value={k.contact_open} />
            </dl>
          </section>

          {/* First, because it is the only panel with a queue behind it: every
              item sitting here is invisible to everyone but the person who
              added it until somebody looks. */}
          {!pendingRes.error && <PendingItems t={t} locale={profile.locale} items={pending} />}

          {/* The two panels a buyer reads first, so they come before the
              operational queues. Revenue is the number being bought; the
              metrics series is the evidence that it is going somewhere. */}
          {!revRes.error && (
            <section className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold">{t.adRevenueTitle}</h2>
                <a
                  href="/admin/export?type=revenue"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  {t.adExport}
                </a>
              </div>

              {revenue.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t.adRevenueNone}</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[28rem] text-left text-sm">
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-line">
                        <th className="pb-2 pr-3 font-medium">{t.adRevMonth}</th>
                        <th className="pb-2 pr-3 text-right font-medium">{t.adRevCharges}</th>
                        <th className="pb-2 pr-3 text-right font-medium">{t.adRevGross}</th>
                        <th className="pb-2 pr-3 text-right font-medium">{t.adRevFees}</th>
                        <th className="pb-2 text-right font-medium">{t.adRevNet}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenue.map((r) => (
                        <tr key={r.month} className="border-b border-line/60">
                          <td className="py-2 pr-3">{r.month}</td>
                          <td className="tnum py-2 pr-3 text-right">
                            {Number(r.charges)}
                            {Number(r.refunds) > 0 && (
                              <span className="ml-1 text-xs text-loss">
                                −{Number(r.refunds)}
                              </span>
                            )}
                          </td>
                          <td className="tnum py-2 pr-3 text-right">
                            {Number(r.gross).toLocaleString()}
                          </td>
                          <td className="tnum py-2 pr-3 text-right text-muted">
                            {Number(r.fees).toLocaleString()}
                          </td>
                          <td className="tnum py-2 text-right font-medium">
                            {Number(r.net).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {!histRes.error && history.length > 0 && (
            <section className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold">{t.adHistoryTitle}</h2>
                <a
                  href="/admin/export?type=metrics"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  {t.adExport}
                </a>
              </div>
              <p className="mt-1 text-xs text-muted">{t.adHistoryLead}</p>

              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Kpi
                  label={t.adHistDays}
                  value={history.length}
                />
                <Kpi
                  label={t.adHistMau}
                  value={Number(history[history.length - 1]?.active_30d ?? 0)}
                />
                <Kpi
                  label={t.adHistPaying}
                  value={Number(history[history.length - 1]?.paying_total ?? 0)}
                />
                <Kpi
                  label={t.adHistMrr}
                  value={formatMoney(
                    Number(history[history.length - 1]?.mrr_jpy ?? 0),
                    "JPY",
                    profile.locale,
                  )}
                />
              </dl>
            </section>
          )}

          {levels.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold">{t.lvTitle}</h2>
              <dl className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-6">
                {levels.map((row) => (
                  <Kpi
                    key={row.level}
                    label={`${t.lvLabel} ${row.level}`}
                    value={Number(row.members)}
                  />
                ))}
              </dl>
            </section>
          )}

          {/* Beside the moderation queue, because it is the same job seen from
              the other end: that queue stops a bad row entering the catalogue,
              this one repairs the ones already in it. */}
          {!dupRes.error && (
            <DuplicateItems t={t} locale={profile.locale} groups={duplicates} />
          )}

          {/* Directly after the moderation queue, because it answers the
              question that queue raises: an item is approved, and then its
              price is wrong, and until now there was nothing to look at. */}
          {!auditRes.error && (
            <PriceAudit t={t} locale={profile.locale} rows={priceAudit} />
          )}

          {emailHealth && (
            <EmailHealth t={t} health={emailHealth} defaultEmail={profile.email ?? ""} />
          )}

          {/* Paid conversion is the first number anyone valuing this business
              asks for, so it sits in the dashboard rather than in a query
              somebody has to remember to run. */}
          {plans && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold">{t.adKpiPlans}</h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Kpi label={t.adKpiPaid} value={Number(plans.paid_total)} />
                <Kpi label={t.adKpiPaid30} value={Number(plans.paid_30d)} />
                <Kpi
                  label={t.adKpiConversion}
                  value={
                    k.users_total > 0
                      ? `${((Number(plans.paid_total) / k.users_total) * 100).toFixed(1)}%`
                      : "—"
                  }
                />
                {/* Free accounts sitting on the ceiling: the people the upgrade
                    prompt is actually in front of, and the best leading
                    indicator of revenue available before payments are live. */}
                <Kpi
                  label={t.adKpiAtLimit}
                  value={Number(plans.at_limit)}
                  tone={Number(plans.at_limit) > 0 ? "text-accent" : ""}
                />
                <Kpi label={t.adKpiNearLimit} value={Number(plans.near_limit)} />
              </dl>
            </section>
          )}

          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-sm font-semibold">{t.adKpiData}</h2>
              <RefreshPricesButton t={t} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Kpi label={t.adKpiItems} value={k.items_total} />
              <Kpi
                label={t.adKpiCoverage}
                value={
                  k.items_total > 0
                    ? `${((k.items_priced / k.items_total) * 100).toFixed(0)}%`
                    : "—"
                }
                tone={
                  k.items_total > 0 && k.items_priced / k.items_total < 0.5 ? "text-loss" : ""
                }
              />
              <Kpi label={t.adKpiSnapshots} value={k.snapshots_total} />
              <Kpi
                label={t.adKpiLastRefresh}
                value={
                  k.last_price_refresh
                    ? new Date(k.last_price_refresh).toLocaleString(
                        profile.locale === "ja" ? "ja-JP" : "en-SG",
                      )
                    : "—"
                }
              />
            </dl>
          </section>

          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-sm font-semibold">
                {t.adContact} <span className="tnum text-muted">({messages.length})</span>
              </h2>
              <a href="/admin/export?type=messages" className="btn-secondary px-3 py-1.5 text-xs">
                {t.adExport}
              </a>
            </div>

            {messages.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{t.adNoContact}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {messages.map((m) => (
                  <li
                    key={m.id}
                    className={`rounded-lg border p-3 ${
                      m.handled ? "border-line opacity-60" : "border-accent/40 bg-accent/5"
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-medium">{m.subject}</p>
                      <p className="tnum text-xs text-muted">
                        {new Date(m.created_at).toLocaleString(
                          profile.locale === "ja" ? "ja-JP" : "en-SG",
                        )}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {m.email}
                      {m.user_id ? ` · ${t.adContactMember}` : ` · ${t.adContactGuest}`}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{m.body}</p>

                    <form action={markContactHandled} className="mt-3">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="handled" value={String(!m.handled)} />
                      <button type="submit" className="btn-secondary px-3 py-1.5 text-xs">
                        {m.handled ? t.adContactReopen : t.adContactDone}
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="text-sm font-semibold">
                {t.adTopItems} <span className="tnum text-muted">({topItems.length})</span>
              </h2>
              <a href="/admin/export?type=items" className="btn-secondary px-3 py-1.5 text-xs">
                {t.adExport}
              </a>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-line">
                    <th className="pb-2 pr-3 font-medium">{t.mkAddOwnName}</th>
                    <th className="pb-2 pr-3 font-medium">{t.mkCategory}</th>
                    <th className="pb-2 pr-3 font-medium">{t.itSource}</th>
                    <th className="pb-2 pr-3 text-right font-medium">{t.adHolders}</th>
                    <th className="pb-2 text-right font-medium">{t.pfValue}</th>
                  </tr>
                </thead>
                <tbody>
                  {topItems.map((i) => (
                    <tr key={i.item_id} className="border-b border-line/60">
                      <td className="py-2 pr-3">
                        <Link href={`/items/${i.item_id}`} className="rounded hover:underline">
                          {i.name}
                        </Link>
                      </td>
                      <td className="py-2 pr-3 text-muted">{i.category}</td>
                      {/* The double-check.
                          
                          A price with no way to see what it was a price OF is
                          a number the operator can only believe or disbelieve.
                          The link opens the very listings the median was taken
                          over, and the query underneath it is what was asked —
                          which is usually where a wrong answer is visible
                          before the price is. */}
                      <td className="py-2 pr-3">
                        {i.source_url ? (
                          <a
                            href={i.source_url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-accent underline underline-offset-2"
                          >
                            {i.source_type ?? t.itSource} ↗
                          </a>
                        ) : (
                          <span className="text-muted">{i.source_type ?? "—"}</span>
                        )}
                        {i.search_query && (
                          <span className="mt-0.5 block max-w-[18rem] truncate text-[11px] text-muted">
                            {i.search_query}
                          </span>
                        )}
                      </td>
                      <td className="tnum py-2 pr-3 text-right">{Number(i.holders)}</td>
                      <td className="tnum py-2 text-right">
                        {i.current_price === null
                          ? <span className="text-muted">{t.mkNoPrice}</span>
                          : formatMoney(
                              Number(i.current_price),
                              (i.currency ?? "JPY") as "JPY" | "SGD" | "USD",
                              profile.locale,
                            )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">
                  {t.adPortfolios} <span className="tnum text-muted">({members.length})</span>
                </h2>
                {/* Stated at the point of download, not buried in a policy: the
                    file is personal data the moment it leaves this page. */}
                <p className="mt-1 text-xs text-muted">{t.adExportNote}</p>
              </div>
              <a href="/admin/export?type=members" className="btn-secondary px-3 py-1.5 text-xs">
                {t.adExport}
              </a>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[54rem] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-line">
                    <th className="pb-2 pr-3 font-medium">{t.authEmail}</th>
                    <th className="pb-2 pr-3 font-medium">{t.authDisplayName}</th>
                    <th className="pb-2 pr-3 text-right font-medium">{t.adKpiHoldings}</th>
                    <th className="pb-2 pr-3 text-right font-medium">{t.adTracked}</th>
                    <th className="pb-2 pr-3 text-right font-medium">{t.adCost}</th>
                    <th className="pb-2 pr-3 font-medium">{t.adCategories}</th>
                    <th className="pb-2 pr-3 font-medium">{t.adPlanCol}</th>
                    <th className="pb-2 pr-3 font-medium">{t.adMemberJoined}</th>
                    <th className="pb-2 pr-3 font-medium">{t.adMemberLastSeen}</th>
                    <th className="pb-2 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.user_id} className="border-b border-line/60">
                      <td className="py-2 pr-3">
                        {m.email ?? "—"}
                        {/* An unconfirmed account is a signup that did not
                            complete. Marked here so the member list and the
                            email-delivery panel tell the same story. */}
                        {!m.confirmed && (
                          <span className="ml-1.5 rounded bg-loss/10 px-1.5 py-0.5 text-[10px] text-loss">
                            !{t.adConfirmed}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-muted">{m.display_name ?? "—"}</td>
                      <td className="tnum py-2 pr-3 text-right">{Number(m.holdings_count)}</td>
                      <td className="tnum py-2 pr-3 text-right">
                        {formatMoney(Number(m.tracked_value_jpy), "JPY", profile.locale)}
                      </td>
                      <td className="tnum py-2 pr-3 text-right text-muted">
                        {formatMoney(Number(m.cost_jpy), "JPY", profile.locale)}
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted">{m.categories ?? "—"}</td>
                      <td className="py-2 pr-3 text-xs">
                        {m.unlimited ? (
                          <span className="text-gain">{t.planUnlimited}</span>
                        ) : (
                          <span className="text-muted">{t.planFree}</span>
                        )}
                      </td>
                      <td className="tnum py-2 pr-3 text-muted">
                        {new Date(m.created_at).toLocaleDateString(
                          profile.locale === "ja" ? "ja-JP" : "en-SG",
                        )}
                      </td>
                      <td className="tnum py-2 pr-3 text-muted">
                        {m.last_activity
                          ? new Date(m.last_activity).toLocaleDateString(
                              profile.locale === "ja" ? "ja-JP" : "en-SG",
                            )
                          : "—"}
                      </td>
                      {/* Deletion lives on the row rather than behind a
                          separate screen, because an erasure request names a
                          person and this is the only list that shows who they
                          are. The confirmation is in the component. */}
                      <td className="py-2 align-top">
                        {/* Hidden for the operator's own row. There is exactly
                            one admin (0017, re-asserted in 0029), so that is
                            also the only row admin_delete_user would refuse —
                            and refusing in the UI as well means the button is
                            never offered where it cannot work. */}
                        {m.user_id !== profile.userId && (
                          <DeleteUserButton
                            t={t}
                            userId={m.user_id}
                            email={m.email ?? null}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Last, because it is a record rather than a task. It belongs on
              the page all the same: an action nobody can review is an action
              nobody can be held to. */}
          {!auditLogRes.error && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold">{t.adAuditTitle2}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t.adAuditLead2}</p>

              {auditLog.length === 0 ? (
                <p className="mt-3 text-sm text-muted">{t.adAuditNone}</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[40rem] text-left text-sm">
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-line">
                        <th className="pb-2 pr-3 font-medium">{t.adAuditWhen}</th>
                        <th className="pb-2 pr-3 font-medium">{t.adAuditAction}</th>
                        <th className="pb-2 pr-3 font-medium">{t.adAuditActor}</th>
                        <th className="pb-2 font-medium">{t.adAuditDetail}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLog.map((a) => (
                        <tr key={a.id} className="border-b border-line/60">
                          <td className="tnum py-2 pr-3 text-xs text-muted">
                            {new Date(a.created_at).toLocaleString(
                              profile.locale === "ja" ? "ja-JP" : "en-SG",
                            )}
                          </td>
                          <td className="py-2 pr-3">{a.action}</td>
                          <td className="py-2 pr-3 text-xs text-muted">
                            {a.actor_email ?? "—"}
                          </td>
                          <td className="py-2 text-xs text-muted">{a.detail ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

        </>
      )}
    </div>
  );
}

function Kpi({
  label,
  value,
  tone = "",
}: {
  label: string;
  value: string | number;
  tone?: string;
}) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`tnum mt-0.5 text-lg font-semibold ${tone}`}>{value}</dd>
    </div>
  );
}
