"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/site/LogoMark";
import { Turnstile } from "@/components/auth/Turnstile";
import {
  resendConfirmation,
  signInWithPassword,
  signUpWithPassword,
  type ActionState,
} from "./actions";

type Mode = "signin" | "signup";

const initial: ActionState = {};

export function LoginForm({
  next,
  initialError,
}: {
  next: string;
  initialError?: string;
}) {
  const [mode, setMode] = useState<Mode>("signin");

  const [signInState, signInAction, signInPending] = useActionState(
    signInWithPassword,
    initial,
  );
  const [signUpState, signUpAction, signUpPending] = useActionState(
    signUpWithPassword,
    initial,
  );

  const [resendState, resendAction, resendPending] = useActionState(
    resendConfirmation,
    initial,
  );
  // トークンは使い切りなので、応答が返るたびにウィジェットを作り直す
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setAttempt((n) => n + 1);
  }, [signInState, signUpState, resendState]);

  const state = mode === "signin" ? signInState : signUpState;
  const pending = mode === "signin" ? signInPending : signUpPending;
  const action = mode === "signin" ? signInAction : signUpAction;

  return (
    <main className="container-narrow px-5 py-10 lg:py-16 relative z-10 min-h-screen flex flex-col">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 self-start mb-8"
      >
        <LogoMark />
        <div>
          <div className="display font-bold text-[15px] leading-none tracking-tight text-ink">
            X Border Hub
          </div>
        </div>
      </Link>

      <div className="auth-card">
        <h1 className="font-bold text-[22px] text-ink mb-5">
          {mode === "signup" ? "アカウントを作成" : "ログイン"}
        </h1>

        {/* Mode tabs */}
        <div className="inline-flex gap-1 p-1 bg-cream border border-ink/15 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-colors ${
              mode === "signin" ? "bg-ink text-cream" : "text-ink-soft"
            }`}
          >
            ログイン
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-colors ${
              mode === "signup" ? "bg-ink text-cream" : "text-ink-soft"
            }`}
          >
            新規登録
          </button>
        </div>

        {state.ok && state.message && (
          <div className="mb-4 bg-jade/20 border border-jade rounded-xl p-3 text-[14px] text-ink leading-relaxed">
            ✓ {state.message}
          </div>
        )}
        {(state.error || initialError) && (
          <div className="mb-4 bg-paper border border-ink/15 rounded-xl p-3 text-[14px] text-ink leading-relaxed">
            {state.error ?? initialError}
          </div>
        )}

        {state.resendTo && (
          <form
            action={resendAction}
            className="mb-5 border-l-2 border-ink/20 pl-3 text-[14px] text-ink-soft leading-relaxed"
          >
            <input type="hidden" name="email" value={state.resendTo} />
            <p>
              {resendState.message ??
                resendState.error ??
                "確認メールが見つからない場合は再送できます。"}
            </p>
            <Turnstile key={`resend-${attempt}`} />
            <button
              type="submit"
              disabled={resendPending}
              className="mt-1 py-2 font-bold text-blue underline underline-offset-2 disabled:opacity-60"
            >
              {resendPending ? "送信中…" : "確認メールを再送する"}
            </button>
          </form>
        )}

        <form action={action} className="space-y-4">
          <input type="hidden" name="next" value={next} />

          <div>
            <label className="label" htmlFor="email">
              メールアドレス
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="field"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="label" htmlFor="password">
              パスワード
              {mode === "signup" && (
                <span className="text-ink-faint font-normal">
                  {" "}
                  (8 文字以上)
                </span>
              )}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              className="field"
              placeholder="••••••••"
            />
          </div>

          <Turnstile key={`${mode}-${attempt}`} />

          <button
            type="submit"
            disabled={pending}
            className="btn-primary w-full disabled:opacity-60"
          >
            {pending
              ? "送信中…"
              : mode === "signup"
                ? "アカウントを作成"
                : "ログイン"}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M5 12h14M13 5l7 7-7 7" />
            </svg>
          </button>
        </form>

        {/* Password reset entry — always visible when in sign-in mode */}
        {mode === "signin" && (
          <p className="text-[14px] text-ink-soft mt-4 text-center">
            パスワードを忘れた?{" "}
            <Link
              href="/login/forgot"
              className="text-blue font-bold underline underline-offset-2"
            >
              再設定する
            </Link>
          </p>
        )}

        <p className="text-[13px] text-ink-faint mt-5 leading-relaxed">
          続行することで、X Border Hub の
          <Link
            href="/legal/terms"
            className="text-ink font-bold underline underline-offset-2"
          >
            利用規約
          </Link>
          と
          <Link
            href="/legal/privacy"
            className="text-ink font-bold underline underline-offset-2"
          >
            プライバシーポリシー
          </Link>
          に同意したものとみなされます。
        </p>
      </div>

    </main>
  );
}
