import type { Metadata } from "next";
import { SignupForm } from "@/components/app/auth-forms";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return <><h1 className="sr-only">Create account</h1><SignupForm google={env.googleAuthEnabled} /></>;
}
