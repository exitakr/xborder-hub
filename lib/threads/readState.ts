"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * 既読状態。端末ごとに localStorage へ保存する(件数と時刻だけで、本文は持たない)。
 * seen[id] = 最後に開いたときの { 返信数, 時刻 }
 */
type Seen = Record<string, { r: number; t: number }>;
type State = { since: number; seen: Seen };

const KEY = "xbh.threads.read.v1";
const DAY = 86_400_000;
const MAX = 300;

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* 保存領域が使えない環境では毎回初期状態になるだけ */
  }
  // 初回から全件を「未読」にしない。直近 3 日分だけを新着とする
  return { since: Date.now() - 3 * DAY, seen: {} };
}

function save(s: State) {
  try {
    const entries = Object.entries(s.seen)
      .sort((a, b) => b[1].t - a[1].t)
      .slice(0, MAX);
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ since: s.since, seen: Object.fromEntries(entries) }),
    );
  } catch {
    /* noop */
  }
}

/** スレッドを開いたときに呼ぶ。戻り値は前回開いた時刻(初回は null)。 */
export function markThreadRead(id: string, replies: number): number | null {
  const s = load();
  const prev = s.seen[id]?.t ?? null;
  s.seen[id] = { r: replies, t: Date.now() };
  save(s);
  return prev;
}

/** SSR と食い違わないよう、マウント後に読み込む。 */
export function useThreadReadState() {
  const [state, setState] = useState<State | null>(null);
  useEffect(() => {
    const s = load();
    save(s);
    setState(s);
  }, []);

  return useCallback(
    (t: { id: string; replies: number; createdAt?: string }) => {
      if (!state || !t.createdAt) return { unread: false, newReplies: 0 };
      const seen = state.seen[t.id];
      if (!seen)
        return {
          unread: new Date(t.createdAt).getTime() > state.since,
          newReplies: 0,
        };
      const newReplies = Math.max(0, t.replies - seen.r);
      return { unread: newReplies > 0, newReplies };
    },
    [state],
  );
}
