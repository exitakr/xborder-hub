import "server-only";

import { createClient } from "@/lib/supabase/server";

const SCHEMA_MISSING = /relation .* does not exist/i;

export type ActiveCommunity = {
  id: string;
  kind: "country" | "industry" | "role";
  label: string;
};

/**
 * Active communities for user-facing surfaces (/threads strip). Readable by
 * any authenticated user via communities_select_auth (0002). Admin-approved
 * communities show up here, so approval has a visible effect.
 */
export async function fetchActiveCommunities(): Promise<ActiveCommunity[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("communities")
      .select("id, kind, label")
      .eq("active", true)
      .order("created_at", { ascending: true })
      .limit(30);
    if (error) {
      if (!SCHEMA_MISSING.test(error.message)) {
        console.error("[communities] fetchActive", error);
      }
      return [];
    }
    return (data ?? []) as ActiveCommunity[];
  } catch (err) {
    console.error("[communities] fetchActive (catch)", err);
    return [];
  }
}
