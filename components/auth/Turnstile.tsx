"use client";

import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Api = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Api;
  }
}

let loader: Promise<void> | null = null;
function load() {
  loader ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = SRC;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      loader = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(el);
  });
  return loader;
}

/**
 * Cloudflare Turnstile。キー未設定なら何も描画しない。トークンは 1 回限り
 * なので、送信ごとに親が `key` を変えて作り直すこと。トークンは hidden input
 * (cf-turnstile-response) として同じ form に入る。
 */
export function Turnstile() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    let id: string | undefined;
    let gone = false;
    load()
      .then(() => {
        if (!gone && ref.current && window.turnstile) {
          id = window.turnstile.render(ref.current, {
            sitekey: SITE_KEY,
            language: "ja",
          });
        }
      })
      .catch(() => {});
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, []);
  return SITE_KEY ? <div ref={ref} className="min-h-[65px]" /> : null;
}
