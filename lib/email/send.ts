import "server-only";

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; reason: string; retryable: boolean };

export function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * アプリから送るメールの唯一の出口 (Resend)。例外は投げず、必ず結果を返す。
 * - 8 秒でタイムアウト
 * - 429 / 5xx / 通信断だけ再試行。403(ドメイン未認証)等は再試行しても無駄
 * - Idempotency-Key で再試行による二重送信を防ぐ
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey: string;
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[email] RESEND_API_KEY is not set — nothing was sent");
    return { ok: false, reason: "not_configured", retryable: false };
  }
  const from =
    process.env.EMAIL_FROM ?? "X Border Hub <noreply@xbordercareer.com>";

  let last: SendResult = { ok: false, reason: "unknown", retryable: true };
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(500 * 2 ** attempt);
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": input.idempotencyKey,
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          // 改行を落としてヘッダ注入を防ぐ
          subject: input.subject.replace(/[\r\n]+/g, " ").slice(0, 200),
          html: input.html,
          text: input.text,
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const json = (await res.json()) as { id?: string };
        return { ok: true, id: json.id ?? "" };
      }
      const detail = (await res.text()).slice(0, 300);
      const retryable = res.status === 429 || res.status >= 500;
      last = { ok: false, reason: `http_${res.status}: ${detail}`, retryable };
      if (!retryable) break;
    } catch (err) {
      last = { ok: false, reason: String(err), retryable: true };
    }
  }
  // 宛先は個人情報なのでログに残さない
  console.error("[email] send failed", input.idempotencyKey, last);
  return last;
}
