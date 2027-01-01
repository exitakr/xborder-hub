"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { needsOnboarding } from "@/lib/profile/onboarding";
import { allow, clientIp, RATE_LIMITED } from "@/lib/security/rateLimit";
import { safeNext } from "@/lib/security/safeNext";
import {
  emailOnlySchema,
  parseInput,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@/lib/validation/schemas";

export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  /** 確認メールの再送ボタンを出すべき宛先 */
  resendTo?: string;
};

type AuthError = { message: string; code?: string; status?: number };

/** Turnstile のトークン。未導入なら undefined のまま Supabase に渡る */
function captcha(formData: FormData) {
  const t = formData.get("cf-turnstile-response");
  return typeof t === "string" && t ? t : undefined;
}

/** メールを発生させる操作の共通制限(宛先ごと + 接続元ごと) */
async function allowMail(email: string) {
  const [byEmail, byIp] = await Promise.all([
    allow("mail_email", email),
    allow("mail_ip", await clientIp()),
  ]);
  return byEmail && byIp;
}

/**
 * 利用者に見せるべき送信失敗なら文言を返す。「登録の有無」が分かる種類の
 * エラーは null(= 成功と同じ表示)にしてログだけ残す。
 */
function mailFailure(where: string, error: AuthError): string | null {
  console.error(`[auth] ${where}`, error.status, error.code, error.message);
  if (error.code === "captcha_failed") return friendly(error);
  // 「60 秒以内の再送」は登録済みの宛先でだけ起きる。表示すると登録の有無が
  // 分かってしまうため成功扱いにする(直前のメールは送信済み)。
  if (/security purposes/i.test(error.message)) return null;
  if (error.status === 429 || /rate limit/i.test(error.message))
    return "メールの送信回数が上限に達しました。しばらく待ってから再度お試しください。";
  // SMTP 側の失敗は 500 で返る (例: "Error sending confirmation email")
  if (/sending .*(mail|email)/i.test(error.message) || (error.status ?? 0) >= 500)
    return "メールを送信できませんでした。時間をおいて再度お試しいただくか、お問い合わせください。";
  return null;
}

async function siteOrigin() {
  // Prefer the configured canonical URL so email links always point at the
  // production domain (and match Supabase's redirect allow-list), even from
  // preview deployments or behind a proxy.
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

export async function signInWithPassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseInput(signInSchema, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error };
  const { email, password } = parsed.data;

  // 宛先だけをキーにすると、第三者がわざと失敗して本人を締め出せる。
  // そのため「メール + 接続元」と「接続元」の 2 本で数える。
  const ip = await clientIp();
  const [byEmail, byIp] = await Promise.all([
    allow("login_email", `${email}|${ip}`),
    allow("login_ip", ip),
  ]);
  if (!byEmail || !byIp) return { error: RATE_LIMITED };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: captcha(formData) },
  });
  if (error) {
    return {
      error: friendly(error),
      ...(error.code === "email_not_confirmed" ? { resendTo: email } : {}),
    };
  }

  const next = safeNext(formData.get("next"));
  if (await needsOnboarding()) {
    redirect(`/welcome?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
}

export async function signUpWithPassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseInput(signUpSchema, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error };
  const { email, password } = parsed.data;
  if (!(await allow("signup_ip", await clientIp())) || !(await allowMail(email)))
    return { error: RATE_LIMITED };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const next = safeNext(formData.get("next"));
  const emailRedirectTo = `${origin}/auth/callback?next=${encodeURIComponent(
    next,
  )}`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo, captchaToken: captcha(formData) },
  });
  const SENT: ActionState = {
    ok: true,
    resendTo: email,
    message:
      "確認メールを送信しました。受信箱(または迷惑メールフォルダ)のリンクから登録を完了してください。すでに登録済みのアドレスには届きません。その場合はログインするか、パスワードを再設定してください。",
  };
  if (error) {
    // 登録済みかどうかを第三者に教えないため、未登録時と同じ表示にする
    if (error.code === "user_already_exists") return SENT;
    return { error: mailFailure("signUp", error) ?? friendly(error) };
  }

  // If Supabase project has "Confirm email" turned OFF, signUp returns a
  // session immediately and we can drop the user straight into the app.
  if (data.session) {
    if (await needsOnboarding()) {
      redirect(`/welcome?next=${encodeURIComponent(next)}`);
    }
    redirect(next);
  }

  return SENT;
}

/** 確認メールの再送。登録の有無によらず同じ文言を返す。 */
export async function resendConfirmation(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseInput(emailOnlySchema, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error };
  const { email } = parsed.data;
  if (!(await allowMail(email))) return { error: RATE_LIMITED, resendTo: email };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/mypage")}`,
      captchaToken: captcha(formData),
    },
  });
  const failed = error && mailFailure("resend", error);
  if (failed) return { error: failed, resendTo: email };
  return {
    ok: true,
    resendTo: email,
    message:
      "確認メールを再送しました。数分待っても届かない場合は、迷惑メールフォルダをご確認ください。",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete("xb_onb");
  redirect("/login");
}

/**
 * Sends a password-recovery email via Supabase. The email link points back
 * to /auth/callback?next=/reset-password so the user ends up on the reset
 * form with a fresh recovery session.
 */
export async function requestPasswordReset(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseInput(emailOnlySchema, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error };
  const { email } = parsed.data;
  if (!(await allowMail(email))) return { error: RATE_LIMITED };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
    captchaToken: captcha(formData),
  });
  const failed = error && mailFailure("resetPassword", error);
  if (failed) return { error: failed };

  return {
    ok: true,
    message:
      "パスワード再設定リンクをメールで送信しました。受信箱(または迷惑メールフォルダ)のリンクをクリックして、新しいパスワードを設定してください。",
  };
}

/**
 * Updates the password for the currently authenticated user. Called from
 * /reset-password after the recovery session has been exchanged via
 * /auth/callback.
 */
export async function updatePassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseInput(updatePasswordSchema, Object.fromEntries(formData));
  if (!parsed.ok) return { error: parsed.error };
  const { password } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      error:
        "リカバリーセッションが見つかりません。もう一度メールのリンクからアクセスしてください。",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: friendly(error) };
  }
  // 乗っ取り後の復旧を想定し、他の端末のセッションを無効化する
  await supabase.auth.signOut({ scope: "others" });

  redirect("/mypage");
}

function friendly({ message, code }: AuthError) {
  if (code === "captcha_failed") {
    return "ロボットではないことの確認に失敗しました。もう一度お試しください。";
  }
  if (code === "weak_password") {
    return "推測されやすいパスワードです。別のパスワードを設定してください。";
  }
  if (code === "same_password") {
    return "現在と異なるパスワードを設定してください。";
  }
  if (/Invalid login credentials/i.test(message)) {
    return "メールアドレスまたはパスワードが間違っています";
  }
  if (/Email not confirmed/i.test(message)) {
    return "メールアドレスの確認が完了していません。受信箱のリンクをご確認ください。";
  }
  if (/User already registered/i.test(message)) {
    return "このメールアドレスは既に登録されています。ログインしてください。";
  }
  if (/rate limit/i.test(message)) {
    return "リクエストが多すぎます。しばらく待ってから再度お試しください。";
  }
  if (/email.*not.*allowed|disabled/i.test(message)) {
    return "サインアップが無効化されているか、メールが許可されていません。管理者にお問い合わせください。";
  }
  console.error("[auth] unmapped error", code, message);
  return "処理に失敗しました。時間をおいて再度お試しください。";
}
