import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // 3 色だけで組む: 白 / 墨 / 深緑。淡色はすべて墨か深緑を白に薄めたもの。
      // 旧トークン名 (cream, blue, jade …) は既存マークアップ互換のための別名。
      colors: {
        cream: "#FFFFFF",
        paper: "#F4F5F4",
        ink: { DEFAULT: "#1B1F1D", soft: "#5F6361", faint: "#6F7371" },
        accent: { DEFAULT: "#1A4D2E", deep: "#123721", soft: "#E8EDE9" },
        blue: {
          DEFAULT: "#1A4D2E",
          deep: "#123721",
          bright: "#1A4D2E",
          soft: "#E8EDE9",
        },
        jade: { DEFAULT: "#DCE4DE", deep: "#1A4D2E" },
        mustard: "#DCE4DE",
        plum: "#5F6361",
      },
      fontFamily: {
        sans: ["var(--font-plex)", "Hiragino Sans", "sans-serif"],
      },
      // IBM Plex Sans JP は 400 / 600 の 2 ウェイトのみ読み込む
      fontWeight: { medium: "400", semibold: "600", bold: "600" },
    },
  },
  plugins: [],
};

export default config;
