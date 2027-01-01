"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useStreak } from "@/lib/streak";
import { openDailyQuestionThread } from "./actions";
import { questionForDate, type DailyQuestion as DQ } from "./dailyQuestions";

/**
 * Daily prompt above the thread list. The question rotates once per day (deterministic
 * by date). 答える opens the shared thread for today's question — created
 * lazily on first tap (migration 0013) — so everyone answers in one place
 * as comments. Also shows the visit streak once it reaches 2 days.
 *
 * Rendered only after mount so the SSR HTML never disagrees with the
 * client's local date / localStorage streak (avoids hydration mismatch).
 */
export function DailyQuestion() {
  const router = useRouter();
  const [q, setQ] = useState<DQ | null>(null);
  const [dateStr, setDateStr] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const streak = useStreak();

  useEffect(() => {
    const now = new Date();
    setQ(questionForDate(now));
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    setDateStr(`${y}-${m}-${d}`);
  }, []);

  if (!q) return null;

  function answer() {
    setError(null);
    startTransition(async () => {
      const res = await openDailyQuestionThread(dateStr);
      if (res.ok) {
        router.push(`/thread?id=${res.id}`);
        return;
      }
      if (res.needLogin) {
        router.push(`/login?next=${encodeURIComponent("/threads")}`);
        return;
      }
      setError(res.error ?? "スレッドを開けませんでした。");
    });
  }

  return (
    <section className="border-t border-ink/15 py-4">
      <p className="text-[13px] text-ink-soft">
        今日の質問
        {streak >= 2 && `・${streak}日続けて訪問中`}
      </p>
      <div className="flex items-baseline justify-between gap-4 mt-0.5">
        <p className="text-[16px] text-ink">{q.q}</p>
        <button
          type="button"
          onClick={answer}
          disabled={pending}
          className="flex-none py-1 text-[15px] font-bold text-accent disabled:opacity-50"
        >
          {pending ? "開いています" : "答える"}
        </button>
      </div>
      {error && <p className="text-[14px] form-error mt-1">{error}</p>}
    </section>
  );
}
