"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { notifyContactSubmission } from "@/lib/email/notifyContact";
import { allow, clientIp, RATE_LIMITED } from "@/lib/security/rateLimit";
import { contactSchema, parseInput } from "@/lib/validation/schemas";

export type ContactCategory =
  | "general"
  | "account"
  | "report"
  | "business"
  | "bug";

export type ContactState =
  | { ok?: undefined; error?: undefined }
  | { ok: true }
  | { ok?: undefined; error: string };

/**
 * Accept a contact-form submission. Persists into contact_submissions
 * (migration 0008), which remains the source of truth and can be reviewed
 * from Supabase Dashboard → Table Editor. Anonymous users may submit;
 * authenticated users' rows carry their user_id so they can later view
 * their own history. Also fires a best-effort notification email (see
 * lib/email/notifyContact.ts) so submissions show up as a list in an inbox
 * without needing the Supabase dashboard.
 */
export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Honeypot — humans don't fill hidden fields.
  if (formData.get("website")) return { ok: true }; // accept and discard

  const parsed = parseInput(contactSchema, {
    email: formData.get("email"),
    name: formData.get("name"),
    category: formData.get("category") ?? "general",
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { email, name, category, subject, body } = parsed.data;

  const ip = await clientIp();
  if (!(await allow("contact_ip", ip))) return { error: RATE_LIMITED };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const h = await headers();
    const userAgent = h.get("user-agent")?.slice(0, 500) ?? null;

    // 匿名送信者には SELECT 権限が無く id を読み戻せないため、先に採番する
    const id = randomUUID();
    const { error } = await supabase.from("contact_submissions").insert({
      id,
      user_id: user?.id ?? null,
      email,
      name,
      category,
      subject,
      body,
      ip: ip === "unknown" ? null : ip,
      user_agent: userAgent,
    });

    if (error) {
      if (/relation .* does not exist/i.test(error.message)) {
        return {
          error:
            "DB がまだ準備できていません。supabase/migrations/0008_contact_submissions.sql を実行してください。",
        };
      }
      console.error("[contact] submitContact", error);
      return { error: "送信に失敗しました。時間をおいてお試しください。" };
    }

    // after() は応答後も関数を生かしたまま処理を完走させる(Vercel の waitUntil)。
    // 単なる `void promise` だと途中で凍結され、送信されないことがある。
    after(() =>
      notifyContactSubmission({ id, category, subject, body, email, name }),
    );
    return { ok: true };
  } catch (err) {
    console.error("[contact] submitContact (catch)", err);
    return { error: "通信エラーが発生しました。" };
  }
}
