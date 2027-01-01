/**
 * ログイン後の遷移先を同一オリジンのパスに限定する(オープンリダイレクト対策)。
 * "//evil.com" だけでなく、ブラウザが "//" と解釈する "/\evil.com" や
 * タブ・改行混じりのパスも弾く。
 */
export function safeNext(next: unknown, fallback = "/mypage"): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (/[\\\u0000-\u001F]/.test(next)) return fallback;
  try {
    const base = "https://internal.invalid";
    const u = new URL(next, base);
    if (u.origin !== base || u.pathname.startsWith("//")) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
