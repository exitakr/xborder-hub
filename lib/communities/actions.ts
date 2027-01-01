"use server";

import { createClient } from "@/lib/supabase/server";
import { dbGuardMessage } from "@/lib/security/rateLimit";
import { communityRequestSchema, parseInput } from "@/lib/validation/schemas";

const SCHEMA_MISSING = /relation .* does not exist/i;

export type CommunityRequestResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function requestCommunityAction(input: {
  kind: string;
  name: string;
  description?: string | null;
}): Promise<CommunityRequestResult> {
  const parsed = parseInput(communityRequestSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    const { data, error } = await supabase
      .from("community_requests")
      .insert({
        requester_id: user.id,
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
      console.error("[community] request", error);
      return {
        ok: false,
        error: dbGuardMessage(error) ?? "申請の送信に失敗しました。",
      };
    }

    return { ok: true, id: data!.id };
  } catch (err) {
    console.error("[community] request (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}
