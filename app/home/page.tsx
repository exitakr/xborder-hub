import { redirect } from "next/navigation";

/** ホームはスレッド一覧に統合した。古いリンクとブックマークのために残す。 */
export default function HomePage() {
  redirect("/threads");
}
