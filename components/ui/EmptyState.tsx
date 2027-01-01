import type { ReactNode } from "react";

/** 0 件のとき: 何が無いか・なぜか・次にできることを、この順で伝える。 */
export function EmptyState({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-t border-ink/15 py-10">
      <p className="text-[17px] font-bold text-ink">{title}</p>
      <p className="text-[15px] text-ink-soft mt-1.5 max-w-prose">{body}</p>
      {children && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-bold text-accent">
          {children}
        </div>
      )}
    </div>
  );
}
