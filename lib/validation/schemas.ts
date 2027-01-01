import { z } from "zod";
import {
  COUNTRY_OPTS,
  ENGLISH_USAGE_OPTS,
  INDUSTRY_OPTS,
  JPY_SALARY_OPTS,
  REMOTE_FREQ_OPTS,
  RENT_OPTS,
  ROLE_OPTS,
  SAVINGS_RATE_OPTS,
  VISA_OPTS,
  WEEKLY_HOURS_OPTS,
} from "@/lib/profile/options";

/**
 * Server Action の入力検証を一か所に集約する。TypeScript の型は実行時には
 * 消えるので、クライアントから来た値は必ずここを通すこと。
 *
 * 文字数は DB の CHECK 制約 (0002 / 0008) と一致させる。
 *
 * サニタイズ方針: HTML エスケープは「出力時」に React が行うため保存時には
 * 掛けない(二重エスケープで本文が壊れる)。保存時に落とすのは、表示を偽装
 * できる制御文字・双方向制御文字・ゼロ幅文字だけ。
 */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
// ZWJ (U+200D) は 👨‍👩‍👧 などの絵文字に必要なので残す
const SPOOFING = /[\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

export function cleanText(s: string): string {
  return s
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL, "")
    .replace(SPOOFING, "")
    .trim();
}
const cleanLine = (s: string) => cleanText(s).replace(/\s*\n\s*/g, " ");

const multi = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label}を入力してください。` })
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(min, `${label}は ${min} 文字以上で入力してください。`)
        .max(max, `${label}は ${max} 文字以内で入力してください。`),
    );
const line = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label}を入力してください。` })
    .transform(cleanLine)
    .pipe(
      z
        .string()
        .min(min, `${label}は ${min} 文字以上で入力してください。`)
        .max(max, `${label}は ${max} 文字以内で入力してください。`),
    );
/** 空文字・undefined・null をまとめて null にする任意項目 */
const optLine = (max: number, label: string) =>
  z
    .string()
    .nullish()
    .transform((v) => cleanLine(v ?? "") || null)
    .pipe(z.string().max(max, `${label}は ${max} 文字以内です。`).nullable());

const uuid = z.guid("対象が正しくありません。");

/* ───────── auth ───────── */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("メールアドレスの形式が正しくありません。"));
// bcrypt は 72 バイトまでしか見ない
const newPassword = z
  .string()
  .min(8, "パスワードは 8 文字以上で入力してください。")
  .refine(
    (v) => new TextEncoder().encode(v).length <= 72,
    "パスワードが長すぎます。",
  );

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "パスワードを入力してください。").max(200),
});
export const signUpSchema = z.object({ email, password: newPassword });
export const emailOnlySchema = z.object({ email });
export const updatePasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, "パスワードが一致しません。");

/* ───────── community ───────── */
const title = line(5, 120, "タイトル");
const threadBody = multi(10, 4000, "本文");

export const createThreadSchema = z.object({
  title,
  body: threadBody,
  category: z.enum(["career", "life", "visa", "salary", "family", "other"], {
    error: "カテゴリを選択してください。",
  }),
  country: optLine(40, "国"),
  industry: optLine(40, "業界"),
  role: optLine(40, "職種"),
});
export const updateThreadSchema = z.object({
  threadId: uuid,
  title,
  body: threadBody,
});
export const threadIdSchema = z.object({ threadId: uuid });
export const commentIdSchema = z.object({ commentId: uuid });
export const addCommentSchema = z.object({
  threadId: uuid,
  parentId: uuid.nullish(),
  body: multi(1, 2000, "コメント"),
});
export const reactionSchema = z.object({
  targetType: z.enum(["thread", "comment"]),
  targetId: uuid,
  kind: z.enum(["up", "down"]),
});
export const chatMessageSchema = z.object({
  roomId: uuid,
  body: multi(1, 4000, "メッセージ"),
});
export const coffeeChatSchema = z.object({
  toUserId: uuid,
  message: multi(10, 1000, "相談内容"),
  preferredWhen: optLine(200, "希望日時"),
});
export const communityRequestSchema = z.object({
  kind: z.enum(["country", "industry", "role"], {
    error: "種別を選択してください。",
  }),
  name: line(2, 80, "コミュニティ名"),
  description: optLine(500, "説明"),
});
export const idSchema = uuid;

/* ───────── contact ───────── */
export const contactSchema = z.object({
  email,
  name: optLine(100, "お名前"),
  category: z.enum(["general", "account", "report", "business", "bug"]),
  subject: line(1, 200, "件名"),
  body: multi(10, 4000, "本文"),
});

/* ───────── compensation ───────── */
type Opts = readonly { v: string }[];
const oneOf = (opts: Opts, label: string) => {
  const allowed = new Set(opts.map((o) => o.v).filter(Boolean));
  return z
    .string({ error: `${label}を選択してください。` })
    .refine((v) => allowed.has(v), `${label}を選択してください。`);
};
const optOneOf = (opts: Opts, label: string) =>
  z
    .union([z.literal(""), oneOf(opts, label)])
    .nullish()
    .transform((v) => v || null);
const rating = (max: number) =>
  z
    .number()
    .int()
    .min(1)
    .max(max)
    .nullish()
    .transform((v) => v ?? null);

const bool = z
  .boolean()
  .nullish()
  .transform((v) => v ?? null);

// 公開 SEO ページに集計値として出るため、選択肢以外の文字列は受け付けない
export const compensationSchema = z.object({
  country: oneOf(COUNTRY_OPTS, "国"),
  city: optLine(60, "都市"),
  industry: oneOf(INDUSTRY_OPTS, "業界"),
  role: oneOf(ROLE_OPTS, "職種"),
  total_comp_range: oneOf(JPY_SALARY_OPTS, "年収レンジ(総額)"),
  base_salary_range: optOneOf(JPY_SALARY_OPTS, "基本給レンジ"),
  bonus_range: z
    .enum(["", "none", "lt_1m", "1_3m", "3_6m", "gte_6m"])
    .nullish()
    .transform((v) => v || null),
  has_equity: bool,
  monthly_rent_range: optOneOf(RENT_OPTS, "家賃"),
  savings_rate_range: optOneOf(SAVINGS_RATE_OPTS, "貯蓄率"),
  life_satisfaction: rating(10),
  weekly_hours_range: optOneOf(WEEKLY_HOURS_OPTS, "労働時間"),
  remote_frequency: optOneOf(REMOTE_FREQ_OPTS, "リモート頻度"),
  english_usage_rate: optOneOf(ENGLISH_USAGE_OPTS, "英語使用率"),
  wlb_satisfaction: rating(5),
  visa_type: optOneOf(VISA_OPTS, "ビザ種別"),
  visa_difficulty: rating(5),
  has_pr: bool,
  overseas_satisfaction: rating(10),
});

/* ───────── profile ───────── */
const s = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => cleanText(v ?? ""))
    .pipe(z.string().max(max, `${max} 文字以内で入力してください。`));
export const careerStepSchema = z.object({
  id: s(80),
  country: s(60),
  company: s(120),
  industry: s(60),
  role: s(60),
  salary: s(60),
  // RPC が ::int にキャストするため、数字以外が入ると検索一覧が全員分落ちる
  startYear: z.string().regex(/^(\d{4})?$/, "開始年が正しくありません。"),
  startMonth: z.string().regex(/^(\d{1,2})?$/, "開始月が正しくありません。"),
  endYear: z.string().regex(/^(\d{4})?$/, "終了年が正しくありません。"),
  endMonth: z.string().regex(/^(\d{1,2})?$/, "終了月が正しくありません。"),
  achievements: s(2000),
  current: z.boolean(),
});
export const profileSchema = z.object({
  name: line(1, 60, "表示名"),
  age: z.string().regex(/^(\d{1,3})?$/, "年齢は数字で入力してください。"),
  fromCountry: s(60),
  fromCity: s(60),
  country: s(60),
  city: s(60),
  tenure: s(60),
  bio: s(2000),
  industry: s(60),
  role: s(60),
  visa: s(60),
  salary: s(60),
  techSkills: z.array(s(60)).max(50),
  businessSkills: z.array(s(60)).max(50),
  goalCountry: s(60),
  goalIndustry: s(60),
  goalRole: s(60),
  goalSalary: s(60),
  ccAvailable: z.boolean(),
  ccTopics: s(500),
  career: z.array(careerStepSchema).max(30),
});
export const onboardingSchema = z.object({
  displayName: line(1, 60, "表示名"),
  fromCountry: s(60),
  fromCity: s(60),
  toCountry: s(60),
  toCity: s(60),
  industry: s(60),
  role: s(60),
  allowCoffeeChat: z.boolean(),
  career: z.array(careerStepSchema).max(30).optional(),
});

/** 検証して「最初のエラー文言」か「型の付いた値」を返す */
export function parseInput<T extends z.ZodType>(
  schema: T,
  input: unknown,
): { ok: true; data: z.output<T> } | { ok: false; error: string } {
  const r = schema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const msg = r.error.issues[0]?.message ?? "";
  // 日本語の文言を持たない zod 既定メッセージは利用者に見せない
  return {
    ok: false,
    error: /[ぁ-んァ-ヶ一-龠]/.test(msg) ? msg : "入力内容が正しくありません。",
  };
}
