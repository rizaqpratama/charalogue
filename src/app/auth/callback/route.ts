import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";

/** Finishes OAuth, email confirmation and password reset links (PKCE code exchange). */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const db = await createClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), env.siteUrl));
  }
  return NextResponse.redirect(new URL("/login?error=link", env.siteUrl));
}
