"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Delete a member and everything of theirs.
 *
 * Authorisation is `admin_delete_user`'s, not this route's. It re-checks
 * `is_admin()` in the database, refuses self-deletion and refuses to delete
 * another admin — which matters because a Server Action is reachable by anyone
 * who can post to it, without ever rendering the page that offers it.
 *
 * The holding photos are removed first, from object storage, which the
 * database delete cannot reach. Order is deliberate: a failed photo cleanup
 * leaves orphaned files behind and the account still deletable, whereas
 * deleting the rows first would lose the only record of which files to remove.
 */
export async function deleteUser(formData: FormData) {
  const id = z.string().uuid().safeParse(formData.get("userId"));
  if (!id.success) return;

  const reasonRaw = formData.get("reason");
  const reason = typeof reasonRaw === "string" ? reasonRaw.trim().slice(0, 500) : "";

  const supabase = await createClient();

  // A courtesy check that produces a clean no-op for a non-admin. The real
  // gate is inside the function below.
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return;

  /*
   * Photos live under `{user_id}/…` in a private bucket, which is why the
   * prefix is enough to find them all. The service-role client is needed here
   * and only here: storage policies scope deletion to the owner of the path,
   * and the owner is the person being deleted.
   */
  try {
    const admin = createAdminClient();
    const { data: files } = await admin.storage.from("holding-photos").list(id.data);
    if (files && files.length > 0) {
      await admin.storage
        .from("holding-photos")
        .remove(files.map((f) => `${id.data}/${f.name}`));
    }
  } catch (err) {
    // Logged, not fatal. An orphaned image in a private bucket is a storage
    // cost; a user whose erasure request could not be honoured because of one
    // is a compliance problem.
    console.error("[admin] could not clear photos before deletion:", err);
  }

  const { error } = await supabase.rpc("admin_delete_user", {
    p_user: id.data,
    p_reason: reason || null,
  });

  if (error) {
    // Never the user's own data, and never the subject's email: this log line
    // outlives the account it refers to.
    console.error("[admin] delete_user failed:", error.message);
  }

  revalidatePath("/admin");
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
