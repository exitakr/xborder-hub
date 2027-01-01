"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { AdminNavLink } from "./AdminNavLink";
import { initials, useProfile } from "@/lib/profile/store";
import { ProfileSync } from "@/lib/profile/ProfileSync";
import { careerLevel } from "@/lib/profile/level";

type Tab = "search" | "threads" | "salaries";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function AppTopBar({ active }: { active?: Tab }) {
  const [profile] = useProfile();
  const monogram = initials(profile.name, 3);
  const level = profile.name ? careerLevel(profile.career) : 0;
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    function onPrompt(e: Event) {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setInstallEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Detect already-installed (standalone) mode.
    const mq = window.matchMedia("(display-mode: standalone)");
    if (mq.matches) setInstalled(true);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleLogoClick(e: React.MouseEvent) {
    if (installEvent) {
      e.preventDefault();
      await installEvent.prompt();
      const { outcome } = await installEvent.userChoice;
      if (outcome === "accepted") setInstallEvent(null);
      return;
    }
    if (installed) return; // default link to /threads
    // iOS doesn't expose beforeinstallprompt — show a hint.
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent;
      if (/iPhone|iPad|iPod/.test(ua) && !/(Chrome|FxiOS|CriOS)/.test(ua)) {
        e.preventDefault();
        alert(
          "ホーム画面に追加するには、Safari の共有ボタン → 「ホーム画面に追加」を選んでください。",
        );
      }
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-cream border-b border-ink/15">
      <ProfileSync />
      <div className="container-app py-2.5 flex items-center justify-between gap-2">
        <Link
          href="/threads"
          onClick={handleLogoClick}
          className="flex items-center gap-2 flex-shrink-0"
          title={
            installEvent
              ? "ホーム画面に追加できます"
              : installed
                ? "X Border Hub"
                : "ホームに戻る"
          }
        >
          <LogoMark />
          <span className="font-bold text-[17px] leading-none text-ink">
            X Border Hub
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          {NAV.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              aria-current={active === n.id ? "page" : undefined}
              className={`hidden lg:inline-block px-3 py-2 text-[15px] ${
                active === n.id
                  ? "text-accent font-bold"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {n.label}
            </Link>
          ))}
          <Link
            href="/thread/new"
            className="hidden lg:block ml-2 px-4 py-2 rounded-full bg-accent text-cream text-[15px] font-bold hover:bg-accent-deep"
          >
            投稿する
          </Link>
          <AdminNavLink />
          {/* Mobile gets the bell in BottomNavMobile — avoid the duplicate. */}
          <Link
            href="/notifications"
            aria-label="通知"
            className="relative ml-1 w-9 h-9 rounded-full border border-ink/15 bg-cream hidden lg:flex items-center justify-center text-ink hover:border-ink/40 transition-colors flex-shrink-0"
            title="通知"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10 21a2 2 0 0 0 4 0" />
            </svg>
          </Link>
          <Link
            href="/mypage"
            className="ml-1 relative w-10 h-10 rounded-full bg-accent-soft flex items-center justify-center text-[13px] font-bold text-ink flex-shrink-0"
            aria-label="マイページ"
            title={
              level > 0 ? `${profile.name} · Lv.${level}` : profile.name
            }
          >
            {monogram}
          </Link>
        </nav>
      </div>
    </header>
  );
}

const NAV: { id: Tab; href: string; label: string }[] = [
  { id: "threads", href: "/threads", label: "スレッド" },
  { id: "search", href: "/search", label: "探す" },
  { id: "salaries", href: "/salaries", label: "年収" },
];
