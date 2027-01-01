"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { dbGuardMessage } from "@/lib/security/rateLimit";
import {
  coffeeChatSchema,
  idSchema,
  parseInput,
} from "@/lib/validation/schemas";

const SCHEMA_MISSING = /relation .* does not exist/i;

export type CcActionResult =
  | { ok: true; id?: string; chatRoomId?: string | null }
  | { ok: false; error: string };

function friendly(error: { message: string }, fallback: string): string {
  if (SCHEMA_MISSING.test(error.message)) {
    return "DB がまだ準備できていません。Supabase のマイグレーションを適用してください。";
  }
  return dbGuardMessage(error) ?? fallback;
}

export async function createCoffeeChatRequest(input: {
  toUserId: string;
  message: string;
  preferredWhen?: string | null;
}): Promise<CcActionResult> {
  const parsed = parseInput(coffeeChatSchema, input);
  if (!parsed.ok) return parsed;
  const { toUserId, message, preferredWhen } = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };
    if (user.id === toUserId)
      return { ok: false, error: "自分自身には申請できません。" };

    const { data, error } = await supabase
      .from("coffee_chat_requests")
      .insert({
        from_user_id: user.id,
        to_user_id: toUserId,
        message,
        preferred_when: preferredWhen,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[cc] createCoffeeChatRequest", error);
      return { ok: false, error: friendly(error, "申請の送信に失敗しました。") };
    }

    revalidatePath("/mypage");
    return { ok: true, id: data!.id };
  } catch (err) {
    console.error("[cc] createCoffeeChatRequest (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}

async function updateStatus(
  id: string,
  next: "approved" | "rejected" | "cancelled",
): Promise<CcActionResult> {
  const parsed = parseInput(idSchema, id);
  if (!parsed.ok) return parsed;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "ログインが必要です。" };

    // 承認・辞退は受信者だけ、取消は申請者だけ(DB の a_guard でも二重に強制)
    const { data, error } = await supabase
      .from("coffee_chat_requests")
      .update({
        status: next,
        responded_at: new Date().toISOString(),
      })
      .eq("id", parsed.data)
      .eq(next === "cancelled" ? "from_user_id" : "to_user_id", user.id)
      .eq("status", "pending")
      .select("chat_room_id")
      .maybeSingle();

    if (error) {
      console.error("[cc] updateStatus", next, error);
      return { ok: false, error: friendly(error, "更新に失敗しました。") };
    }
    if (!data) {
      return {
        ok: false,
        error: "この申請を操作する権限がないか、すでに処理済みです。",
      };
    }

    revalidatePath("/mypage");
    return { ok: true, id, chatRoomId: data.chat_room_id ?? null };
  } catch (err) {
    console.error("[cc] updateStatus (catch)", err);
    return { ok: false, error: "通信エラーが発生しました。" };
  }
}

export async function approveCoffeeChatRequest(id: string) {
  return updateStatus(id, "approved");
}

export async function rejectCoffeeChatRequest(id: string) {
  return updateStatus(id, "rejected");
}

export async function cancelCoffeeChatRequest(id: string) {
  return updateStatus(id, "cancelled");
}
