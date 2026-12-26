"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/redirects";
import { email, loginSchema, password, profileSchema, signupSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { AppError, runAction, unwrap } from "@/server/action";

const fail = (error: string) => ({ ok: false as const, error });

export async function signIn(input: z.input<typeof loginSchema>, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return fail("Confirm your email address first. Check your inbox for the link.");
    if (error.status === 429) return fail("Too many attempts. Wait a minute and try again.");
    if (error.code === "invalid_credentials") return fail("That email and password don't match.");
    console.error(error);
    return fail("We couldn't sign you in. Try again in a moment.");
  }
  redirect(safeNext(next));
}

export async function signUp(input: z.input<typeof signupSchema>): Promise<ActionResult<{ confirm: boolean }>> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const db = await createClient();
  const { data, error } = await db.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { display_name: parsed.data.display_name }, emailRedirectTo: `${env.siteUrl}/auth/callback` },
  });
  if (error) {
    if (error.code === "user_already_exists") return fail("An account with this email already exists. Sign in instead.");
    if (error.code === "weak_password") return fail("Choose a stronger password.");
    if (error.status === 429) return fail("Too many attempts. Wait a minute and try again.");
    console.error(error);
    return fail("We couldn't create your account. Try again in a moment.");
  }
  if (!data.session) return { ok: true, data: { confirm: true } };
  redirect("/");
}

export async function signInWithGoogle(next?: string): Promise<ActionResult> {
  if (!env.googleAuthEnabled) return fail("Google sign-in is not enabled.");
  const db = await createClient();
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(safeNext(next))}` },
  });
  if (error) return fail("We couldn't reach Google. Try again.");
  redirect(data.url);
}

export async function requestPasswordReset(address: string): Promise<ActionResult> {
  const parsed = email.safeParse(address);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const db = await createClient();
  const { error } = await db.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${env.siteUrl}/auth/callback?next=/reset-password`,
  });
  if (error?.status === 429) return fail("Too many requests. Wait a minute and try again.");
  if (error) console.error(error);
  // Same answer whether or not the account exists.
  return { ok: true, data: undefined };
}

export async function updatePassword(value: string): Promise<ActionResult> {
  return runAction(password, value, async (next, { db }) => {
    const { error } = await db.auth.updateUser({ password: next });
    if (error) {
      if (error.code === "same_password") throw new AppError("Choose a password you haven't used here before.");
      if (error.code === "reauthentication_needed") throw new AppError("Sign out and back in, then change your password.");
      throw error;
    }
    return undefined;
  });
}

export async function updateProfile(input: z.input<typeof profileSchema>): Promise<ActionResult> {
  return runAction(profileSchema, input, async (data, { db, user }) => {
    unwrap(await db.from("profiles").update(data).eq("id", user.id).select("id").single());
    return undefined;
  });
}

export async function signOut(): Promise<void> {
  const db = await createClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/login");
}
