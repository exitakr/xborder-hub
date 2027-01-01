import type { Metadata } from "next";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { safeNext } from "@/lib/security/safeNext";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "ログイン / 新規登録",
};

type Props = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNext(rawNext);
  await redirectIfSignedIn(next);
  return <LoginForm next={next} initialError={error} />;
}
