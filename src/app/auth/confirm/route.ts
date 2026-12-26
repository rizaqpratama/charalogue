import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";

/** For email templates that use token hashes, which also work when opened on another device. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token_hash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (token_hash && type) {
    const db = await createClient();
    const { error } = await db.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(new URL(safeNext(params.get("next")), env.siteUrl));
  }
  return NextResponse.redirect(new URL("/login?error=link", env.siteUrl));
}
