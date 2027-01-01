import type { NextConfig } from "next";

const origin = (v: string | undefined) => {
  try {
    return v ? new URL(v).origin : "";
  } catch {
    return "";
  }
};
const supabase = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
const posthog = process.env.NEXT_PUBLIC_POSTHOG_KEY
  ? origin(process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com")
  : "";
// PostHog は追加スクリプトを *-assets ホストから読む
const posthogAssets = posthog.replace(".i.posthog.com", "-assets.i.posthog.com");
const sentry = origin(process.env.NEXT_PUBLIC_SENTRY_DSN);
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? "https://challenges.cloudflare.com"
  : "";
const dev = process.env.NODE_ENV !== "production";

/**
 * script-src の 'unsafe-inline' は意図的。nonce 方式は全ページの動的描画を
 * 要求し、静的生成している /salaries の SEO ページ(約 300)と両立しない。
 * その分、外部スクリプト・フォーム送信先・埋め込み・<base> は全て塞ぐ。
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval'" : ""} ${turnstile} ${posthog} ${posthogAssets}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")} ${posthog} ${posthogAssets} ${sentry} ${dev ? "ws:" : ""}`,
  `frame-src ${turnstile || "'none'"}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const LEGACY_REDIRECTS: { from: string; to: string }[] = [
  { from: "/index.html", to: "/" },
  { from: "/home.html", to: "/home" },
  { from: "/search.html", to: "/search" },
  { from: "/profile.html", to: "/profile" },
  { from: "/mypage.html", to: "/mypage" },
  { from: "/premium.html", to: "/premium" },
  { from: "/login.html", to: "/login" },
  { from: "/chat.html", to: "/chat" },
  { from: "/threads.html", to: "/threads" },
  { from: "/thread.html", to: "/thread" },
  { from: "/thread-new.html", to: "/thread/new" },
  { from: "/404.html", to: "/" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Permanent redirects from the legacy static HTML URLs to the new
    // App Router routes. Catches bookmarks, search-engine snippets, and
    // any in-page link we missed during the migration.
    return LEGACY_REDIRECTS.map(({ from, to }) => ({
      source: from,
      destination: to,
      permanent: true,
    }));
  },
};

export default config;
