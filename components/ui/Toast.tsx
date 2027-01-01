"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type ToastMessage = { id: number; text: string; href?: string; action?: string };

const EVENT = "xbh:toast";

/** 画面遷移をまたいで表示できる。Toaster は RootLayout に 1 つだけ置く。 */
export function toast(text: string, link?: { href: string; label: string }) {
  window.dispatchEvent(
    new CustomEvent<ToastMessage>(EVENT, {
      detail: { id: Date.now(), text, href: link?.href, action: link?.label },
    }),
  );
}

export function Toaster() {
  const [msg, setMsg] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function onToast(e: Event) {
      clearTimeout(timer);
      setMsg((e as CustomEvent<ToastMessage>).detail);
      timer = setTimeout(() => setMsg(null), 4000);
    }
    window.addEventListener(EVENT, onToast);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENT, onToast);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-24 lg:bottom-8 z-[110] px-4 flex justify-center pointer-events-none"
    >
      {msg && (
        <div
          key={msg.id}
          className="toast pointer-events-auto w-full max-w-md bg-ink text-cream rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-[15px]"
        >
          <span>{msg.text}</span>
          {msg.href && (
            <Link
              href={msg.href}
              onClick={() => setMsg(null)}
              className="underline underline-offset-4 whitespace-nowrap"
            >
              {msg.action}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
