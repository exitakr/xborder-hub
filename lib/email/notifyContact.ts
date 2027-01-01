import "server-only";

import { escapeHtml, sendEmail } from "./send";

const CATEGORY_LABELS: Record<string, string> = {
  general: "一般的なご質問・ご要望",
  account: "アカウント削除・データ修正",
  report: "不適切な投稿の通報",
  business: "取材・協業のご相談",
  bug: "不具合の報告",
};

/**
 * お問い合わせを運営に通知する。contact_submissions の行が正本なので、
 * ここが失敗しても利用者の送信は成功扱いのまま(失敗はログに残る)。
 */
export async function notifyContactSubmission(input: {
  id: string;
  category: string;
  subject: string;
  body: string;
  email: string;
  name: string | null;
}): Promise<void> {
  const label = CATEGORY_LABELS[input.category] ?? input.category;
  const name = input.name ?? "(未入力)";
  await sendEmail({
    to: process.env.CONTACT_NOTIFY_EMAIL ?? "contact@xbordercareer.com",
    replyTo: input.email,
    subject: `【お問い合わせ】${label}: ${input.subject}`,
    idempotencyKey: `contact/${input.id}`,
    text: `種別: ${label}\n送信者: ${name} (${input.email})\n件名: ${input.subject}\n\n${input.body}`,
    html: `
      <p><strong>種別:</strong> ${escapeHtml(label)}</p>
      <p><strong>送信者:</strong> ${escapeHtml(name)} (${escapeHtml(input.email)})</p>
      <p><strong>件名:</strong> ${escapeHtml(input.subject)}</p>
      <p><strong>本文:</strong></p>
      <p>${escapeHtml(input.body).replace(/\n/g, "<br>")}</p>`,
  });
}
