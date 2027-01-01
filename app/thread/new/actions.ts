"use server";

import { createClient } from "@/lib/supabase/server";
import { dbGuardMessage } from "@/lib/security/rateLimit";
import { createThreadSchema, parseInput } from "@/lib/validation/schemas";

const SCHEMA_MISSING = /relation .* does not exist/i;

export type CreateThreadResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function createThreadAction(input: {
  country?: string | null;
  industry?: string | null;
  role?: string | null;
  category: string;
  title: string;
  body: string;
}): Promise<CreateThreadResult> {
  const parsed = parseInput(createThreadSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data, error } = await supabase
      .from("threads")
      .insert({
        author_id: user.id,
        ...parsed.data,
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
      console.error("[thread/new] createThreadAction", error);
      return {
        ok: false,
        error: dbGuardMessage(error) ?? "投稿の保存に失敗しました。",
      };
    }

    return { ok: true, id: data!.id };
  } catch (err) {
    console.error("[thread/new] createThreadAction (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}
