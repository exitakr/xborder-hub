export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

/** 一覧ページの読み込み中。実際の行と同じ高さにして表示時のずれを防ぐ。 */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="読み込み中">
      <div className="h-[57px] border-b border-ink/15" />
      <div className="container-app pt-6">
        <div className="app-grid">
          <div className="app-grid-main">
            <Skeleton className="h-7 w-32 mb-5" />
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="thread-row">
                <Skeleton className="h-5 w-11/12 mb-2.5" />
                <Skeleton className="h-5 w-2/3 mb-3.5" />
                <Skeleton className="h-3.5 w-2/5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ThreadSkeleton() {
  return (
    <div role="status" aria-label="読み込み中">
      <div className="h-[57px] border-b border-ink/15" />
      <div className="max-w-2xl mx-auto px-5 pt-6">
        <Skeleton className="h-3.5 w-1/2 mb-4" />
        <Skeleton className="h-7 w-11/12 mb-3" />
        <Skeleton className="h-7 w-1/2 mb-6" />
        <Skeleton className="h-4 w-full mb-3" />
        <Skeleton className="h-4 w-full mb-3" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
