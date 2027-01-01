import Link from "next/link";
import { LogoMark } from "./LogoMark";

export function LandingFooter() {
  return (
    <footer className="px-5 py-10 border-t border-ink/10">
      <div className="container-app">
        <div className="flex items-center gap-2.5 mb-5">
          <LogoMark />
          <div>
            <div className="display font-bold text-[16px] text-ink">
              X Border Hub
            </div>
          </div>
        </div>
        <p className="text-[15px] text-ink-soft mb-6">
          crossing borders,
          <br />
          one career at a time.
        </p>
        <div className="grid grid-cols-2 gap-4 text-[14px] text-ink-soft">
          <div>
            <ul className="space-y-1.5">
              <li>
                <Link href="/threads" className="font-semibold hover:text-ink">
                  ホーム
                </Link>
              </li>
              <li>
                <Link href="/search" className="font-semibold hover:text-ink">
                  フロー検索
                </Link>
              </li>
              <li>
                <Link href="/profile" className="font-semibold hover:text-ink">
                  プロフィール例
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <ul className="space-y-1.5">
              <li>
                <Link
                  href="/legal/terms"
                  className="font-semibold hover:text-ink"
                >
                  利用規約
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacy"
                  className="font-semibold hover:text-ink"
                >
                  プライバシー
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/contact"
                  className="font-semibold hover:text-ink"
                >
                  お問い合わせ
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="text-[12px] text-ink-faint mt-7 font-semibold">
          © 2026 X Border Hub. Made in Singapore.
        </p>
      </div>
    </footer>
  );
}
