"use client";

import { useActionState, useState } from "react";
import type { getDict } from "@oma/core";
import { deleteUser, type DeleteUserState } from "./user-actions";

/**
 * Delete a member and everything of theirs.
 *
 * Two-step on purpose, and the second step is typing. A single confirm dialog
 * is the right weight for an action that can be undone; this one cannot, and
 * the row it is attached to sits in a table of near-identical rows where the
 * mouse is already moving. Requiring the email address to be typed means the
 * destructive click cannot land on the wrong row — the only way to delete an
 * account is to have read which account it is.
 *
 * Everything that matters is enforced in `admin_delete_user`: the is_admin
 * check, the refusal to delete yourself or another admin, and the audit entry
 * written before the delete rather than after. This component only makes the
 * operator slow down.
 */
export function DeleteUserButton({
  t,
  userId,
  email,
}: {
  t: ReturnType<typeof getDict>;
  userId: string;
  email: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<DeleteUserState, FormData>(deleteUser, {});

  // No address means no way to confirm which account this is, so no delete.
  // That case only arises for a row whose auth user has already gone.
  if (!email) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded px-2 py-1 text-xs text-loss underline-offset-2 hover:underline"
      >
        {t.adDeleteUser}
      </button>
    );
  }

  return (
    <form action={action} className="space-y-1.5">
      <input type="hidden" name="userId" value={userId} />
      <p className="text-xs text-loss">{t.adDeleteUserWarn}</p>
      <input
        name="confirm"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder={email}
        aria-label={t.adDeleteUserConfirm}
        autoComplete="off"
        className="field w-full text-xs"
      />
      <input
        name="reason"
        placeholder={t.adDeleteUserReason}
        aria-label={t.adDeleteUserReason}
        className="field w-full text-xs"
      />
      {/* The reason it did not work, where the operator is looking.
          
          Silence on a destructive button is the worst possible feedback: a
          click that could not work looks exactly like one that did, because
          either way the row just sits there. The likeliest cause by far is
          migration 0029 not being applied yet, and that is fixable in a
          minute by someone who is told. */}
      {state.error && (
        <p role="alert" className="break-words text-xs text-loss">
          {state.error}
        </p>
      )}

      <div className="flex gap-1.5">
        <button
          type="submit"
          // Enabled only on an exact match. The server checks nothing about
          // this string — it is here to stop a misaimed click, not an attacker,
          // and an attacker who can post to this action is already an admin.
          disabled={pending || typed.trim().toLowerCase() !== email.toLowerCase()}
          className="rounded bg-loss px-2 py-1 text-xs text-canvas disabled:opacity-40"
        >
          {pending ? t.loading : t.adDeleteUser}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
          className="rounded px-2 py-1 text-xs text-muted hover:text-ink"
        >
          {t.adCancel}
        </button>
      </div>
    </form>
  );
}
