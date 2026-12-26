"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { SchemaForm, TextField } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { email, loginSchema, password, profileSchema, signupSchema } from "@/lib/schemas";
import { requestPasswordReset, signIn, signInWithGoogle, signUp, updatePassword, updateProfile } from "@/server/actions/auth";

const fullWidth = "[&>button]:w-full";
const link = "text-foreground underline underline-offset-3";

function GoogleButton({ next }: { next?: string }) {
  const { run, pending } = useAction();
  return (
    <div className="mt-3">
      <Button variant="outline" className="w-full" disabled={pending} onClick={() => run(() => signInWithGoogle(next))}>Continue with Google</Button>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return <div role="status" className="rounded-lg border p-4"><p className="font-medium">{title}</p><p className="mt-1 text-sm text-muted-foreground">{children}</p></div>;
}

export function LoginForm({ next, google, linkError }: { next?: string; google: boolean; linkError: boolean }) {
  return (
    <>
      {linkError && <p role="alert" className="mb-4 text-sm text-destructive">That link has expired or was already used. Sign in, or request a new one.</p>}
      <SchemaForm schema={loginSchema} defaultValues={{ email: "", password: "" }} submitLabel="Sign in" action={(v) => signIn(v, next)} footerClassName={fullWidth}>
        <TextField name="email" label="Email" type="email" autoComplete="email" autoFocus />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" />
      </SchemaForm>
      {google && <GoogleButton next={next} />}
      <div className="mt-6 flex justify-between text-sm text-muted-foreground">
        <Link href="/signup" className={link}>Create an account</Link>
        <Link href="/forgot-password" className={link}>Forgot password?</Link>
      </div>
    </>
  );
}

export function SignupForm({ google }: { google: boolean }) {
  const [sent, setSent] = useState(false);
  if (sent) return <Notice title="Check your inbox">Open the link we sent to confirm your email address and finish setting up your account.</Notice>;
  return (
    <>
      <SchemaForm schema={signupSchema} defaultValues={{ display_name: "", email: "", password: "" }} submitLabel="Create account"
        action={signUp} onSuccess={(data) => data?.confirm && setSent(true)} footerClassName={fullWidth}>
        <TextField name="display_name" label="Name" autoComplete="name" autoFocus />
        <TextField name="email" label="Email" type="email" autoComplete="email" />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." />
      </SchemaForm>
      {google && <GoogleButton />}
      <p className="mt-6 text-sm text-muted-foreground">Already have an account? <Link href="/login" className={link}>Sign in</Link></p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  if (sent) return <Notice title="Check your inbox">If that address has an account, a reset link is on its way.</Notice>;
  return (
    <>
      <SchemaForm schema={z.object({ email })} defaultValues={{ email: "" }} submitLabel="Send reset link"
        action={(v) => requestPasswordReset(v.email)} onSuccess={() => setSent(true)} footerClassName={fullWidth}>
        <TextField name="email" label="Email" type="email" autoComplete="email" autoFocus />
      </SchemaForm>
      <p className="mt-6 text-sm"><Link href="/login" className={link}>Back to sign in</Link></p>
    </>
  );
}

export function PasswordForm() {
  const [key, setKey] = useState(0);
  return (
    <SchemaForm key={key} schema={z.object({ password })} defaultValues={{ password: "" }} submitLabel="Change password" success="Password changed"
      action={(v) => updatePassword(v.password)} onSuccess={() => setKey(key + 1)} requireChanges footerClassName="justify-start">
      <TextField name="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." />
    </SchemaForm>
  );
}

export function ProfileForm({ displayName }: { displayName: string }) {
  return (
    <SchemaForm schema={profileSchema} defaultValues={{ display_name: displayName }} submitLabel="Save name" success="Name saved"
      action={updateProfile} requireChanges footerClassName="justify-start">
      <TextField name="display_name" label="Name" autoComplete="name" />
    </SchemaForm>
  );
}
