"use client";

import Link from "next/link";

type Tab = "search" | "threads" | "salaries" | "notifications";
type Item = { id: Tab; href: string; label: string; icon: React.ReactNode };

const LEFT: Item[] = [
  {
    id: "threads",
    href: "/threads",
    label: "スレッド",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    id: "search",
    href: "/search",
    label: "探す",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.6-3.6" strokeLinecap="round" />
      </svg>
    ),
  },
];
const RIGHT: Item[] = [
  {
    id: "salaries",
    href: "/salaries",
    label: "年収",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path d="M6 3l6 7 6-7M12 10v11M7.5 13.5h9M7.5 17h9" />
      </svg>
    ),
  },
  {
    id: "notifications",
    href: "/notifications",
    label: "通知",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10 21a2 2 0 0 0 4 0" />
      </svg>
    ),
  },
];

/** スマホの固定ナビ。投稿は親指が届く中央に置く(未ログインなら /login へ)。 */
export function BottomNavMobile({ active }: { active?: Tab }) {
  return (
    <nav
      aria-label="メイン"
      className="bottom-nav-mobile fixed bottom-0 inset-x-0 bg-cream border-t border-ink/15 z-40 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-center h-16">
        {LEFT.map((t) => (
          <NavItem key={t.id} item={t} active={active === t.id} />
        ))}
        <Link
          href="/thread/new"
          aria-label="投稿する"
          className="justify-self-center w-12 h-12 rounded-full bg-accent text-cream flex items-center justify-center active:bg-accent-deep"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
        {RIGHT.map((t) => (
          <NavItem key={t.id} item={t} active={active === t.id} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`h-full flex flex-col items-center justify-center gap-0.5 text-[12px] leading-tight ${
        active ? "text-accent font-bold" : "text-ink-soft"
      }`}
    >
      {item.icon}
      {item.label}
    </Link>
  );
}
