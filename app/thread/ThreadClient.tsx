"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, ROLES } from "@/app/threads/data";
import {
  addCommentAction,
  deleteThreadAction,
  toggleReactionAction,
  updateThreadAction,
} from "./actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";
import { markThreadRead } from "@/lib/threads/readState";
import type { DisplayComment, DisplayThread } from "@/lib/threads/queries";

type VoteState = "up" | "down" | null;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ThreadClient({
  isLoggedIn = false,
  isAuthor = false,
  thread,
  comments = [],
}: {
  isLoggedIn?: boolean;
  isAuthor?: boolean;
  thread: DisplayThread;
  comments?: DisplayComment[];
}) {
  const router = useRouter();
  const [postVote, setPostVote] = useState<VoteState>(null);
  const [commentVotes, setCommentVotes] = useState<Record<string, VoteState>>(
    {},
  );
  const [comment, setComment] = useState("");
  const [replyTo, setReplyTo] = useState<DisplayComment | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(thread.title);
  const [editBody, setEditBody] = useState(thread.body);
  const [editError, setEditError] = useState<string | null>(null);
  const [editPending, startEdit] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePending, startDelete] = useTransition();
  const [editedJustNow, setEditedJustNow] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isPersisted = UUID_RE.test(thread.id);
  const isEdited = thread.edited || editedJustNow;

  // 前回開いた時刻より後のコメントに印を付ける。返信数が変わったら既読も更新する
  const [lastSeen, setLastSeen] = useState<number | null>(null);
  const firstOpen = useRef(true);
  useEffect(() => {
    if (!isPersisted) return;
    const prev = markThreadRead(thread.id, thread.replies);
    if (firstOpen.current) {
      firstOpen.current = false;
      setLastSeen(prev);
    }
  }, [isPersisted, thread.id, thread.replies]);
  const isNew = (c: DisplayComment) =>
    lastSeen !== null && new Date(c.createdAt).getTime() > lastSeen;

  // Close the 3-dot menu when the user clicks outside it.
  useEffect(() => {
    if (!menuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  function openEdit() {
    setMenuOpen(false);
    setEditTitle(thread.title);
    setEditBody(thread.body);
    setEditError(null);
    setEditOpen(true);
  }

  function submitEdit() {
    setEditError(null);
    startEdit(async () => {
      const res = await updateThreadAction({
        threadId: thread.id,
        title: editTitle,
        body: editBody,
      });
      if (res.ok) {
        setEditOpen(false);
        setEditedJustNow(true);
        toast("編集を保存しました");
        router.refresh();
      } else {
        setEditError(res.error);
      }
    });
  }

  function submitDelete() {
    startDelete(async () => {
      const res = await deleteThreadAction({ threadId: thread.id });
      if (res.ok) {
        setConfirmDelete(false);
        toast("投稿を削除しました");
        router.push("/threads");
      } else {
        setEditError(res.error);
        setConfirmDelete(false);
      }
    });
  }

  // Group nested replies under their parent so the UI mirrors the
  // indented "返信" rows from the reference screenshot.
  const { topLevel, repliesBy } = useMemo(() => {
    const top: DisplayComment[] = [];
    const byParent = new Map<string, DisplayComment[]>();
    for (const c of comments) {
      if (c.parentId && comments.some((p) => p.id === c.parentId)) {
        const list = byParent.get(c.parentId) ?? [];
        list.push(c);
        byParent.set(c.parentId, list);
      } else {
        top.push(c);
      }
    }
    return { topLevel: top, repliesBy: byParent };
  }, [comments]);

  // Page-header subtitle mirrors the screenshots: when the post is
  // tagged with a role we surface that, otherwise the category.
  const headerSubtitle = useMemo(() => {
    const roleLabel = ROLES.find((r) => r.v === thread.role)?.label;
    if (roleLabel) return roleLabel;
    return CATEGORIES.find((c) => c.v === thread.category)?.label
      ?.replace(/^[^\p{L}\p{N}]+\s*/u, "")
      .trim();
  }, [thread.role, thread.category]);

  function loginGate(returnTo = `/thread?id=${thread.id}`) {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(returnTo)}`);
      return false;
    }
    return true;
  }

  function togglePostVote(kind: "up" | "down") {
    if (!loginGate()) return;
    setPostVote((v) => (v === kind ? null : kind));
    if (isPersisted) {
      void toggleReactionAction({
        targetType: "thread",
        targetId: thread.id,
        kind,
      });
    }
  }

  function toggleCommentVote(id: string, kind: "up" | "down") {
    if (!loginGate()) return;
    setCommentVotes((v) => ({ ...v, [id]: v[id] === kind ? null : kind }));
    if (UUID_RE.test(id)) {
      void toggleReactionAction({
        targetType: "comment",
        targetId: id,
        kind,
      });
    }
  }

  function startReply(c: DisplayComment) {
    if (!loginGate()) return;
    setReplyTo(c);
    setTimeout(() => commentInputRef.current?.focus(), 0);
  }

  function focusInput() {
    if (!loginGate()) return;
    setReplyTo(null);
    commentInputRef.current?.focus();
  }

  function submitComment() {
    if (!loginGate()) return;
    const body = comment.trim();
    if (!body) return;
    if (!isPersisted) {
      setError(
        "このスレッドはサンプル投稿のため、コメントを保存できません。",
      );
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await addCommentAction({
        threadId: thread.id,
        body,
        parentId: replyTo?.id ?? null,
      });
      if (res.ok) {
        setComment("");
        setReplyTo(null);
        toast(replyTo ? "返信しました" : "コメントしました");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-cream border-b border-ink/10">
        <div className="container-app py-3 flex items-center gap-3">
          <Link
            href="/threads"
            className="w-8 h-8 flex items-center justify-center text-ink flex-shrink-0"
            aria-label="戻る"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="flex-1 min-w-0 text-[15px] text-ink-soft truncate">
            {headerSubtitle}
          </div>
          <button
            type="button"
            onClick={async () => {
              const url =
                typeof window !== "undefined" ? window.location.href : "";
              if (
                typeof navigator !== "undefined" &&
                typeof navigator.share === "function"
              ) {
                try {
                  await navigator.share({ title: thread.title, url });
                  return;
                } catch {
                  /* fall through */
                }
              }
              try {
                await navigator.clipboard.writeText(url);
                toast("URLをコピーしました");
              } catch {
                toast(url);
              }
            }}
            className="w-8 h-8 flex items-center justify-center text-ink-soft flex-shrink-0"
            aria-label="共有"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="6" r="2.5" />
              <circle cx="18" cy="18" r="2.5" />
              <path d="M8.5 11l7-3.5M8.5 13l7 3.5" />
            </svg>
          </button>
        </div>
      </header>

      <main className="min-h-screen pb-32">
        <div className="max-w-2xl mx-auto">
          {/* Original post */}
          <article className="px-5 py-5 border-b border-ink/10">
            <div className="relative">
              <AuthorLine
                label={thread.authorLabel}
                posted={thread.posted}
                edited={isEdited}
                showMenu={isAuthor && isPersisted}
                onMenuClick={() => setMenuOpen((v) => !v)}
              />
              {menuOpen && (
                <div
                  ref={menuRef}
                  className="absolute right-0 top-6 z-30 bg-cream border border-ink/15 rounded-xl overflow-hidden w-32"
                >
                  <button
                    type="button"
                    onClick={openEdit}
                    className="w-full text-left px-3 py-2 text-[14px] font-bold text-ink hover:bg-cream"
                  >
                    編集
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                    className="w-full text-left px-3 py-2 text-[14px] font-bold form-error hover:bg-cream border-t border-ink/10"
                  >
                    削除
                  </button>
                </div>
              )}
            </div>
            <h1 className="font-bold text-[22px] lg:text-[26px] text-ink leading-[1.5] mt-3">
              {thread.title}
            </h1>
            <p className="text-[16px] leading-[1.8] text-ink whitespace-pre-line break-words mt-3">
              {thread.body}
            </p>

            <Reactions
              up={(isPersisted ? thread.ups : 0) + (postVote === "up" ? 1 : 0)}
              down={
                (isPersisted ? thread.downs : 0) + (postVote === "down" ? 1 : 0)
              }
              voted={postVote}
              onUp={() => togglePostVote("up")}
              onDown={() => togglePostVote("down")}
              onReply={focusInput}
            />
          </article>

          <h2 className="px-5 pt-6 pb-4 text-[15px] font-bold text-ink">
            返信 {comments.length}
          </h2>

          {/* Comments */}
          <div className="px-5">
            {topLevel.length === 0 && (
              <EmptyState
                title={
                  isPersisted
                    ? "まだ返信がありません"
                    : "これは見本のスレッドです"
                }
                body={
                  isPersisted
                    ? "似た経験や、少し知っていることだけでも役に立ちます。"
                    : "実際の投稿ではないため、返信は保存されません。"
                }
              >
                {isPersisted ? (
                  <button type="button" onClick={focusInput}>
                    最初の返信を書く
                  </button>
                ) : (
                  <Link href="/threads">スレッド一覧に戻る</Link>
                )}
              </EmptyState>
            )}
            {topLevel.map((c) => {
              const replies = repliesBy.get(c.id) ?? [];
              return (
                <div key={c.id} className="border-t border-ink/15 py-5">
                  <CommentRow
                    c={c}
                    isNew={isNew(c)}
                    isOp={c.authorHandle === thread.authorHandle}
                    voted={commentVotes[c.id] ?? null}
                    onUp={() => toggleCommentVote(c.id, "up")}
                    onDown={() => toggleCommentVote(c.id, "down")}
                    onReply={() => startReply(c)}
                  />
                  {replies.length > 0 && (
                    <div className="mt-4 ml-1 pl-4 border-l-2 border-ink/15 space-y-5">
                      {replies.map((r) => (
                        <CommentRow
                          key={r.id}
                          c={r}
                          isNew={isNew(r)}
                          isOp={r.authorHandle === thread.authorHandle}
                          voted={commentVotes[r.id] ?? null}
                          onUp={() => toggleCommentVote(r.id, "up")}
                          onDown={() => toggleCommentVote(r.id, "down")}
                          onReply={() => startReply(c)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Comment input — fixed at bottom, matches screenshot footer */}
      <div className="fixed bottom-0 left-0 right-0 pb-[env(safe-area-inset-bottom)] bg-cream border-t border-ink/10 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3">
          {replyTo && (
            <div className="flex items-center justify-between text-[13px] text-ink-soft mb-1.5">
              <span>
                <span className="font-bold">{replyTo.authorLabel}</span> に返信
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="font-bold underline"
              >
                キャンセル
              </button>
            </div>
          )}
          {error && (
            <p className="text-[13px] font-bold form-error mb-1.5">{error}</p>
          )}
          <div className="flex items-center gap-2">
            <textarea
              ref={commentInputRef}
              rows={1}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onFocus={() => {
                if (!isLoggedIn) {
                  router.push(
                    `/login?next=${encodeURIComponent(`/thread?id=${thread.id}`)}`,
                  );
                }
              }}
              placeholder={
                isLoggedIn ? "返信を書く" : "返信するにはログイン"
              }
              className="flex-1 px-4 py-2.5 bg-paper border border-transparent rounded-lg text-[16px] leading-[1.5] text-ink resize-none outline-none focus:border-accent"
              style={{ maxHeight: 96 }}
            />
            <button
              type="button"
              onClick={submitComment}
              disabled={(isLoggedIn && !comment.trim()) || pending}
              className="w-11 h-11 bg-accent text-cream rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-30"
              aria-label="送信"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
              >
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Edit modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-end lg:items-center justify-center"
          onClick={() => !editPending && setEditOpen(false)}
        >
          <div
            className="bg-cream w-full lg:max-w-lg lg:rounded-xl rounded-t-2xl border border-ink/15 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="display font-bold text-[16px] text-ink">投稿を編集</h2>
              <button
                type="button"
                onClick={() => !editPending && setEditOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-ink-soft"
                aria-label="閉じる"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <label className="label">タイトル</label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={120}
              className="field mb-3"
            />
            <label className="label">本文</label>
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              maxLength={4000}
              rows={8}
              className="field"
            />
            {editError && (
              <p className="text-[13px] font-bold form-error mt-2">{editError}</p>
            )}
            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => !editPending && setEditOpen(false)}
                className="px-4 py-2 text-[14px] font-bold text-ink-soft"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={submitEdit}
                disabled={editPending}
                className="btn-primary px-5 disabled:opacity-50"
              >
                {editPending ? "保存中…" : "保存する"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center px-5"
          onClick={() => !deletePending && setConfirmDelete(false)}
        >
          <div
            className="bg-cream border border-ink/15 rounded-xl p-5 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="display font-bold text-[15px] text-ink">投稿を削除しますか?</p>
            <p className="text-[14px] text-ink-soft mt-1.5 leading-relaxed">
              削除すると元に戻せません。コメントも一緒に削除されます。
            </p>
            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => !deletePending && setConfirmDelete(false)}
                className="px-4 py-2 text-[14px] font-bold text-ink-soft"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={submitDelete}
                disabled={deletePending}
                className="px-5 py-2 rounded-full text-[14px] font-bold bg-ink text-cream disabled:opacity-50"
              >
                {deletePending ? "削除中…" : "削除する"}
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}

/* ────────────────────────── helpers ────────────────────────── */

function AuthorLine({
  label,
  posted,
  isOp = false,
  isNew = false,
  edited = false,
  showMenu = false,
  onMenuClick,
}: {
  label: string;
  posted: string;
  isOp?: boolean;
  isNew?: boolean;
  edited?: boolean;
  showMenu?: boolean;
  onMenuClick?: () => void;
}) {
  return (
    <div className="flex items-start gap-3 text-[13px] text-ink-soft">
      <p className="min-w-0">
        {isNew && <span className="unread-dot" role="img" aria-label="新着" />}
        <span className="font-bold text-ink">{isOp ? "投稿者" : label}</span>
        {isOp && `・${label}`}
        {`・${posted}`}
        {edited && "・編集済み"}
      </p>
      {showMenu && (
        <button
          type="button"
          onClick={onMenuClick}
          className="ml-auto -my-2 -mr-2 p-2 text-ink-soft"
          aria-label="この投稿のメニュー"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
          </svg>
        </button>
      )}
    </div>
  );
}

function Reactions({
  up,
  down,
  voted,
  onUp,
  onDown,
  onReply,
}: {
  up: number;
  down: number;
  voted: VoteState;
  onUp: () => void;
  onDown: () => void;
  onReply: () => void;
}) {
  const cls = (on: boolean) =>
    `py-2 ${on ? "text-accent font-bold" : "text-ink-soft"}`;
  return (
    <div className="flex items-center gap-5 mt-1 text-[14px]">
      <button
        type="button"
        onClick={onUp}
        aria-pressed={voted === "up"}
        className={cls(voted === "up")}
      >
        参考になった{up > 0 && ` ${up}`}
      </button>
      <button
        type="button"
        onClick={onDown}
        aria-pressed={voted === "down"}
        className={cls(voted === "down")}
      >
        違うと思う{down > 0 && ` ${down}`}
      </button>
      <button
        type="button"
        onClick={onReply}
        className="py-2 ml-auto font-bold text-accent"
      >
        返信する
      </button>
    </div>
  );
}

function CommentRow({
  c,
  isNew,
  isOp,
  voted,
  onUp,
  onDown,
  onReply,
}: {
  c: DisplayComment;
  isNew: boolean;
  isOp: boolean;
  voted: VoteState;
  onUp: () => void;
  onDown: () => void;
  onReply: () => void;
}) {
  return (
    <div>
      <AuthorLine
        label={c.authorLabel}
        posted={c.posted}
        isOp={isOp}
        isNew={isNew}
      />
      <p className="text-[16px] leading-[1.8] text-ink whitespace-pre-line break-words mt-1">
        {c.body}
      </p>
      <Reactions
        up={c.ups + (voted === "up" ? 1 : 0)}
        down={c.downs + (voted === "down" ? 1 : 0)}
        voted={voted}
        onUp={onUp}
        onDown={onDown}
        onReply={onReply}
      />
    </div>
  );
}
