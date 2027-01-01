"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { dbGuardMessage } from "@/lib/security/rateLimit";
import {
  addCommentSchema,
  parseInput,
  reactionSchema,
  threadIdSchema,
  updateThreadSchema,
} from "@/lib/validation/schemas";

const SCHEMA_MISSING = /relation .* does not exist/i;

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

/**
 * Edit a thread the caller owns. RLS already restricts the row to the
 * author so an UPDATE from a non-author returns 0 rows — we detect that
 * and surface a permission error.
 */
export async function updateThreadAction(input: {
  threadId: string;
  title: string;
  body: string;
}): Promise<ActionResult> {
  const parsed = parseInput(updateThreadSchema, input);
  if (!parsed.ok) return parsed;
  const { threadId, title, body } = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data, error } = await supabase
      .from("threads")
      .update({ title, body })
      .eq("id", threadId)
      .eq("author_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      if (SCHEMA_MISSING.test(error.message)) {
        return { ok: false, error: "DB がまだ準備できていません。" };
      }
      console.error("[thread] updateThreadAction", error);
      return { ok: false, error: "編集の保存に失敗しました。" };
    }
    if (!data) {
      return { ok: false, error: "編集できる権限がありません。" };
    }

    revalidatePath(`/thread`);
    return { ok: true, id: data.id };
  } catch (err) {
    console.error("[thread] updateThreadAction (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}

/** Delete a thread the caller owns. Comments cascade via the FK. */
export async function deleteThreadAction(input: {
  threadId: string;
}): Promise<ActionResult> {
  const parsed = parseInput(threadIdSchema, input);
  if (!parsed.ok) return parsed;
  const { threadId } = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data, error } = await supabase
      .from("threads")
      .delete()
      .eq("id", threadId)
      .eq("author_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      if (SCHEMA_MISSING.test(error.message)) {
        return { ok: false, error: "DB がまだ準備できていません。" };
      }
      console.error("[thread] deleteThreadAction", error);
      return { ok: false, error: "削除に失敗しました。" };
    }
    if (!data) {
      return { ok: false, error: "削除できる権限がありません。" };
    }

    revalidatePath("/threads");
    return { ok: true };
  } catch (err) {
    console.error("[thread] deleteThreadAction (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}

export async function addCommentAction(input: {
  threadId: string;
  body: string;
  parentId?: string | null;
}): Promise<ActionResult> {
  const parsed = parseInput(addCommentSchema, input);
  if (!parsed.ok) return parsed;
  const { threadId, parentId, body } = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data, error } = await supabase
      .from("comments")
      .insert({
        thread_id: threadId,
        author_id: user.id,
        parent_id: parentId ?? null,
        body,
      })
      .select("id")
      .single();

    if (error) {
      if (SCHEMA_MISSING.test(error.message)) {
        return {
          ok: false,
          error:
            "DB がまだ準備できていません。Supabase のマイグレーションを適用してください。",
        };
      }
      console.error("[thread] addCommentAction", error);
      return {
        ok: false,
        error: dbGuardMessage(error) ?? "コメントの保存に失敗しました。",
      };
    }

    revalidatePath(`/thread`);
    return { ok: true, id: data?.id };
  } catch (err) {
    console.error("[thread] addCommentAction (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}

/**
 * Toggle a 👍/👎 on a thread or comment. Three-state: tapping the same
 * kind removes it; tapping the other kind flips it. Counts are kept in
 * sync by the tg_sync_reaction_counts trigger from migration 0002.
 */
export async function toggleReactionAction(input: {
  targetType: "thread" | "comment";
  targetId: string;
  kind: "up" | "down";
}): Promise<ActionResult> {
  const parsed = parseInput(reactionSchema, input);
  if (!parsed.ok) return parsed;
  const { targetType, targetId, kind } = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data: existing, error: selErr } = await supabase
      .from("reactions")
      .select("id, kind")
      .eq("user_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .maybeSingle();

    if (selErr) {
      if (SCHEMA_MISSING.test(selErr.message)) {
        return {
          ok: false,
          error: "DB がまだ準備できていません。",
        };
      }
      console.error("[thread] toggleReaction select", selErr);
      return { ok: false, error: "リアクションに失敗しました。" };
    }

    if (existing && existing.kind === kind) {
      // Same kind → remove (un-vote)
      const { error } = await supabase
        .from("reactions")
        .delete()
        .eq("id", existing.id)
        .eq("user_id", user.id);
      if (error) {
        console.error("[thread] toggleReaction delete", error);
        return { ok: false, error: "リアクションに失敗しました。" };
      }
    } else if (existing) {
      // Other kind → flip
      const { error } = await supabase
        .from("reactions")
        .update({ kind })
        .eq("id", existing.id)
        .eq("user_id", user.id);
      if (error) {
        console.error("[thread] toggleReaction update", error);
        return { ok: false, error: "リアクションに失敗しました。" };
      }
    } else {
      const { error } = await supabase.from("reactions").insert({
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
        kind,
      });
      if (error) {
        console.error("[thread] toggleReaction insert", error);
        return {
          ok: false,
          error: dbGuardMessage(error) ?? "リアクションに失敗しました。",
        };
      }
    }

    return { ok: true };
  } catch (err) {
    console.error("[thread] toggleReaction (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}
