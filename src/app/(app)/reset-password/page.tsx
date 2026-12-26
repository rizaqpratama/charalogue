import type { Metadata } from "next";
import { PasswordForm } from "@/components/app/auth-forms";
import { PageHeader } from "@/components/common/layout";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return <div className="max-w-sm"><PageHeader title="Choose a new password" /><PasswordForm /></div>;
}
