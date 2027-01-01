import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createStaticClient } from "@/lib/supabase/static";

export type Bucket =
  | "login_email"
  | "login_ip"
  | "signup_ip"
  | "mail_email"
  | "mail_ip"
  | "contact_ip";

export const RATE_LIMITED =
  "短時間に操作が集中しています。しばらく待ってから再度お試しください。";

/** Vercel が付与する接続元 IP。クライアントは上書きできない */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/**
 * 上限内なら true。カウンタは Postgres (migration 0017) にあるため、
 * サーバーレスの複数インスタンス間でも共有される。
 *
 * 障害時は「通す」。制限用 DB の不調で全員がログインできなくなる方が
 * 被害が大きく、Supabase Auth 自体の制限も残るため。
 */
export async function allow(bucket: Bucket, id: string): Promise<boolean> {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) {
    console.error("[rate-limit] RATE_LIMIT_SECRET is not set — limits are OFF");
    return true;
  }
  const key = createHmac("sha256", secret)
    .update(`${bucket}:${id.toLowerCase()}`)
    .digest("hex");
  try {
    const { data, error } = await createStaticClient().rpc(
      "consume_rate_limit",
      { p_bucket: bucket, p_key: key },
    );
    if (error) {
      console.error("[rate-limit]", bucket, error.message);
      return true;
    }
    return data !== false;
  } catch (err) {
    console.error("[rate-limit] (catch)", bucket, err);
    return true;
  }
}

/** DB トリガ (0017) が投げるエラーを利用者向けの文言に変換する */
export function dbGuardMessage(error: { message: string }): string | null {
  if (/rate_limited/.test(error.message)) return RATE_LIMITED;
  if (/cc_duplicate/.test(error.message))
    return "このメンバーにはすでに申請中です。返信をお待ちください。";
  if (/cc_not_accepting/.test(error.message))
    return "このメンバーは現在 Coffee Chat を受け付けていません。";
  if (/cc_invalid_transition/.test(error.message))
    return "この申請を操作する権限がないか、すでに処理済みです。";
  if (/invalid_parent/.test(error.message))
    return "返信先のコメントが見つかりません。";
  return null;
}
