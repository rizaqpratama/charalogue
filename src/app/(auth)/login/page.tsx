import type { Metadata } from "next";
import { LoginForm } from "@/components/app/auth-forms";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="sr-only">Sign in</h1>
      <LoginForm next={typeof next === "string" ? next : undefined} google={env.googleAuthEnabled} linkError={error === "link"} />
    </>
  );
}
