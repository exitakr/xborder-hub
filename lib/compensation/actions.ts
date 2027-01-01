"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { compensationSchema, parseInput } from "@/lib/validation/schemas";

const SCHEMA_MISSING =
  /relation .* does not exist|column .* does not exist/i;

export type CompSubmission = {
  country: string;
  city?: string;
  industry: string;
  role: string;

  base_salary_range?: string;
  bonus_range?: string;
  has_equity?: boolean | null;
  total_comp_range: string;

  monthly_rent_range?: string;
  savings_rate_range?: string;
  life_satisfaction?: number | null;

  weekly_hours_range?: string;
  remote_frequency?: string;
  english_usage_rate?: string;
  wlb_satisfaction?: number | null;

  visa_type?: string;
  visa_difficulty?: number | null;
  has_pr?: boolean | null;
  overseas_satisfaction?: number | null;
};

export type CompActionResult = { ok: true } | { ok: false; error: string };

export type CompShareStats = {
  sampleN: number;
  scope: "country_role" | "country";
  /** % of contributors whose comp bucket is <= yours; null when n<5. */
  percentile: number | null;
  /** Convenience: max(1, 100 - percentile) — the "top X%" headline. */
  topPct: number | null;
};

/**
 * Approximate percentile for the post-completion share card (migration
 * 0016). Bucketed comp so it's a coarse "top X%", gated at n>=5 to protect
 * anonymity and avoid meaningless stats. Never returns row-level data.
 */
export async function getCompShareStats(input: {
  country: string;
  role: string;
  range: string;
}): Promise<CompShareStats | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .rpc("comp_percentile", {
        p_country: input.country,
        p_role: input.role,
        p_range: input.range,
      })
      .maybeSingle();
    if (error || !data) {
      if (error && !SCHEMA_MISSING.test(error.message)) {
        console.error("[comp] getCompShareStats", error);
      }
      return null;
    }
    const r = data as { sample_n: number; scope: string; percentile: number | null };
    const pct = r.percentile == null ? null : Number(r.percentile);
    return {
      sampleN: Number(r.sample_n ?? 0),
      scope: r.scope === "country" ? "country" : "country_role",
      percentile: pct,
      topPct: pct == null ? null : Math.max(1, 100 - pct),
    };
  } catch (err) {
    console.error("[comp] getCompShareStats (catch)", err);
    return null;
  }
}

export async function submitCompensation(
  input: CompSubmission,
): Promise<CompActionResult> {
  const parsed = parseInput(compensationSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { error } = await supabase.from("compensation_data").upsert(
      {
        user_id: user.id,
        ...parsed.data,
        reported_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (error) {
      if (SCHEMA_MISSING.test(error.message)) {
        return {
          ok: false,
          error:
            "DB がまだ準備できていません。supabase/migrations/0004_onboarding_comp.sql を実行してください。",
        };
      }
      console.error("[comp] submitCompensation", error);
      return { ok: false, error: "保存に失敗しました。もう一度お試しください。" };
    }

    revalidatePath("/salaries");
    return { ok: true };
  } catch (err) {
    console.error("[comp] submitCompensation (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}
