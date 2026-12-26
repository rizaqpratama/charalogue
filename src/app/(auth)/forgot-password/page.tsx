import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/app/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return <><h1 className="mb-4 font-medium">Reset your password</h1><ForgotPasswordForm /></>;
}
