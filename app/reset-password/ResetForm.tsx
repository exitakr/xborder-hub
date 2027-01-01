"use client";

import { useActionState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/site/LogoMark";
import { updatePassword, type ActionState } from "@/app/login/actions";

const initial: ActionState = {};

export function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);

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
        <div className="mb-6">
          <h1 className="font-bold text-[22px] text-ink">
            新しいパスワードを設定
          </h1>
          <p className="text-[15px] text-ink-soft mt-3 leading-relaxed">
            8 文字以上のパスワードを設定してください。設定後は自動的にログインします。
          </p>
        </div>

        {state.error && (
          <div className="mb-4 bg-paper border border-ink/15 rounded-xl p-3 text-[14px] text-ink leading-relaxed">
            {state.error}
          </div>
        )}

        <form action={action} className="space-y-4">
          <div>
            <label className="label" htmlFor="password">
              新しいパスワード <span className="text-ink-faint font-normal">(8 文字以上)</span>
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="field"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="label" htmlFor="confirm">
              もう一度入力
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="field"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={pending}
            className="btn-primary w-full disabled:opacity-60"
          >
            {pending ? "更新中…" : "パスワードを更新"}
          </button>
        </form>
      </div>

    </main>
  );
}
