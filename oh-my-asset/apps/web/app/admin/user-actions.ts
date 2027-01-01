"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface DeleteUserState {
  /** Shown verbatim to the operator. Empty on success. */
  error?: string;
  deleted?: boolean;
}

/**
 * Delete a member and everything of theirs.
 *
 * Authorisation is `admin_delete_user`'s, not this action's. It re-checks
 * `is_admin()` in the database, refuses self-deletion and refuses to delete
 * another admin — which matters because a Server Action is reachable by anyone
 * who can post to it, without ever rendering the page that offers it.
 *
 * WHY THE ERROR COMES BACK TO THE SCREEN
 *
 * The first version logged failures to the server console and returned
 * nothing, so a click that could not work looked identical to one that did:
 * the row simply stayed. The operator of this dashboard is one person who is
 * not reading Vercel logs, and the overwhelmingly likely failure — migration
 * 0029 not applied yet, so the function does not exist — is one they can fix
 * in a minute if told. A silent failure on a destructive button is worse than
 * a blunt message.
 */
export async function deleteUser(
  _prev: DeleteUserState,
  formData: FormData,
): Promise<DeleteUserState> {
  const id = z.string().uuid().safeParse(formData.get("userId"));
  if (!id.success) return { error: "Bad user id." };

  const reasonRaw = formData.get("reason");
  const reason = typeof reasonRaw === "string" ? reasonRaw.trim().slice(0, 500) : "";

  const supabase = await createClient();

  const { data: isAdmin, error: adminErr } = await supabase.rpc("is_admin");
  if (adminErr) return { error: `is_admin() failed: ${adminErr.message}` };
  if (!isAdmin) return { error: "Not an administrator." };

  /*
   * Photos first, through the Storage API.
   *
   * Not through SQL: Postgres refuses a direct DELETE on `storage.objects`
   * (storage.protect_delete), precisely so that rows cannot be removed while
   * the underlying files stay behind. The API deletes both, which is why this
   * step lives here and cannot be done in a migration.
   *
   * Failure is logged and not fatal: an orphaned image in a private bucket is
   * a storage cost, whereas an erasure request that could not be honoured
   * because of one is a compliance problem.
   */
  let photoNote = "";
  try {
    const admin = createAdminClient();
    const { data: files, error: listErr } = await admin.storage
      .from("holding-photos")
      .list(id.data);

    if (listErr) {
      photoNote = ` (photos not cleared: ${listErr.message})`;
    } else if (files && files.length > 0) {
      const { error: rmErr } = await admin.storage
        .from("holding-photos")
        .remove(files.map((f) => `${id.data}/${f.name}`));
      if (rmErr) photoNote = ` (photos not cleared: ${rmErr.message})`;
    }
  } catch (err) {
    // Most likely SUPABASE_SERVICE_ROLE_KEY is not set on this deployment.
    photoNote = ` (photos not cleared: ${err instanceof Error ? err.message : "storage unavailable"})`;
  }

  const { error } = await supabase.rpc("admin_delete_user", {
    p_user: id.data,
    p_reason: reason || null,
  });

  if (error) {
    // Never the subject's email — this text is shown and may be screenshotted,
    // and that address is the thing being erased.
    console.error("[admin] delete_user failed:", error.message);

    // The one failure worth naming, because the remedy is a single step.
    if (/does not exist|schema cache/i.test(error.message)) {
      return {
        error:
          "admin_delete_user() not found — migration 0029 has not been applied to this database yet.",
      };
    }
    if (/cannot_delete_self/.test(error.message)) {
      return { error: "You cannot delete your own account from here." };
    }
    if (/cannot_delete_admin/.test(error.message)) {
      return { error: "That account is an administrator." };
    }
    return { error: error.message };
  }

  revalidatePath("/admin");
  return { deleted: true, error: photoNote ? `Deleted${photoNote}` : undefined };
}

/**
 * Hand the admin role to another account.
 *
 * Exists because 0029 made `is_admin` unwritable through the ordinary client
 * path. Without a sanctioned route, transferring the product at sale would
 * mean editing the database by hand — and the whole point of the handover
 * documentation is that nothing requires that.
 */
export async function transferOwnership(formData: FormData) {
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim() : "";
  if (!email || email.length > 320) return;

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return;

  const { error } = await supabase.rpc("admin_transfer_ownership", { p_email: email });
  if (error) console.error("[admin] transfer_ownership failed:", error.message);

  revalidatePath("/admin");
}
