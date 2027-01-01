import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/guard";
import {
  adaptThreadRow,
  fetchJoinedThreadIds,
  fetchThreads,
} from "@/lib/threads/queries";
import { isCurrentUserAdmin } from "@/lib/admin/queries";
import { fetchActiveCommunities } from "@/lib/communities/queries";
import { fetchDismissedSampleKeys } from "@/lib/samples/queries";
import { enforceOnboarding } from "@/lib/profile/onboarding";
import { ThreadsClient } from "./ThreadsClient";

export const metadata: Metadata = {
  title: "スレッド",
};

export const dynamic = "force-dynamic";

export default async function ThreadsPage() {
  await enforceOnboarding("/threads");
  const user = await getCurrentUser();
  const [rows, joinedIds, isAdmin, dismissedKeys, communities] = await Promise.all([
    fetchThreads(),
    user ? fetchJoinedThreadIds(user.id) : [],
    isCurrentUserAdmin(),
    fetchDismissedSampleKeys(),
    fetchActiveCommunities(),
  ]);
  const dbThreads = rows.map(adaptThreadRow);
  return (
    <ThreadsClient
      isLoggedIn={!!user}
      dbThreads={dbThreads}
      joinedIds={joinedIds}
      isAdmin={isAdmin}
      dismissedKeys={dismissedKeys}
      communities={communities}
    />
  );
}
