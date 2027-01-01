import { timingSafeEqual, createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { escapeHtml, sendEmail } from "@/lib/email/send";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Supabase の Database Webhook (notifications への INSERT) を受けてメールを送る。
 * 設定しなければ一切動かない。手順は EMAIL_SETUP.md を参照。
 */
const payload = z.object({
  type: z.literal("INSERT"),
  table: z.literal("notifications"),
  record: z.object({ id: z.guid() }),
});

const MAILABLE = new Set(["chat_request", "chat_approved", "thread_reply", "dm"]);

const digest = (s: string) => createHash("sha256").update(s).digest();

export async function POST(req: Request) {
  const secret = process.env.NOTIFY_WEBHOOK_SECRET;
  const given = req.headers.get("x-webhook-secret") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(secret))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = payload.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("[notify] SUPABASE_SERVICE_ROLE_KEY is not set");
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }
  const db = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 受け取った本文は信用せず、id で DB から引き直す
  const { data: n } = await db
    .from("notifications")
    .select("id, user_id, kind, title, href, read, created_at")
    .eq("id", parsed.data.record.id)
    .maybeSingle();
  if (!n || n.read || !MAILABLE.has(n.kind)) {
    return NextResponse.json({ skipped: true });
  }

  // 会話の連投で受信箱を埋めない: 同じ相手の未読 DM が 30 分以内にあれば送らない
  if (n.kind === "dm") {
    const { count } = await db
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", n.user_id)
      .eq("kind", "dm")
      .eq("href", n.href)
      .eq("read", false)
      .neq("id", n.id)
      .gte("created_at", new Date(Date.now() - 30 * 60_000).toISOString());
    if (count) return NextResponse.json({ skipped: true });
  }

  const [{ data: profile }, { data: account }] = await Promise.all([
    db
      .from("profiles")
      .select("visibility_settings")
      .eq("id", n.user_id)
      .maybeSingle(),
    db.auth.admin.getUserById(n.user_id),
  ]);
  const settings = (profile?.visibility_settings ?? {}) as {
    email_notifications?: boolean;
  };
  const to = account?.user?.email;
  if (!to || settings.email_notifications === false) {
    return NextResponse.json({ skipped: true });
  }

  const site = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.xbordercareer.com"
  ).replace(/\/$/, "");
  const link = `${site}${typeof n.href === "string" && /^\/(?![/\\])/.test(n.href) ? n.href : "/notifications"}`;
  // 本文(会話内容)は載せない。誤送信や覗き見で漏れるのを避けるため
  const sent = await sendEmail({
    to,
    subject: `${n.title} — X Border Hub`,
    idempotencyKey: `notification/${n.id}`,
    text: `${n.title}\n\n内容を確認する: ${link}\n\nメール通知の停止: ${site}/mypage`,
    html: `<p>${escapeHtml(n.title)}</p><p><a href="${escapeHtml(link)}">内容を確認する</a></p><p style="font-size:12px;color:#666">メール通知は<a href="${escapeHtml(site)}/mypage">マイページ</a>で停止できます。</p>`,
  });
  return NextResponse.json({ sent: sent.ok }, { status: sent.ok ? 200 : 502 });
}
