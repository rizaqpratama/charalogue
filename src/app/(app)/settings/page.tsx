import type { Metadata } from "next";
import { PasswordForm, ProfileForm } from "@/components/app/auth-forms";
import { ThemePicker } from "@/components/app/theme-picker";
import { PageHeader, Section } from "@/components/common/layout";
import { requireSession } from "@/lib/supabase/server";
import { unwrap } from "@/server/action";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { db, user } = await requireSession();
  const profile = unwrap(await db.from("profiles").select("display_name").eq("id", user.id).single());
  return (
    <div className="max-w-md">
      <PageHeader title="Settings" />
      <div className="grid gap-10">
        <Section title="Profile" description={`Signed in as ${user.email}`}><ProfileForm displayName={profile.display_name ?? ""} /></Section>
        <Section title="Theme"><ThemePicker /></Section>
        <Section title="Password"><PasswordForm /></Section>
      </div>
    </div>
  );
}
