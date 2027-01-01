import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_JP } from "next/font/google";
import { Toaster } from "@/components/ui/Toast";
import { AnalyticsProvider } from "./providers/AnalyticsProvider";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://xborder-hub.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "X Border Hub — 海外で働く前に、答え合わせができる場所",
    template: "%s — X Border Hub",
  },
  description:
    "先に行った人が、道を残す。次に何を積めば海外で勝てるのか — その答えを見つけるコミュニティ。",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    siteName: "X Border Hub",
    locale: "ja_JP",
    title: "X Border Hub — 海外で働く前に、答え合わせができる場所",
    description:
      "先に行った人が、道を残す。次に何を積めば海外で勝てるのか — その答えを、リアルに歩いた人から見つける。",
  },
  twitter: {
    card: "summary_large_image",
    title: "X Border Hub — 海外で働く前に、答え合わせができる場所",
    description:
      "先に行った人が、道を残す。crossing borders, one career at a time.",
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

// 和文は subset 指定ができないため preload を切り、使う範囲だけを遅延で読む
const plex = IBM_Plex_Sans_JP({
  weight: ["400", "600"],
  preload: false,
  display: "swap",
  variable: "--font-plex",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className={plex.variable} style={{ colorScheme: "light" }}>
      <head>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body className="font-sans">
        <AnalyticsProvider>{children}</AnalyticsProvider>
        <Toaster />
      </body>
    </html>
  );
}
