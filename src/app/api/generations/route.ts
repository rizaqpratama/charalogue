import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { getGenerationHistory } from "@/server/repositories/generation";

/** Recent generation jobs and current usage, polled by the studio while something is running. */
export async function GET() {
  if (!(await getUser())) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  try {
    return NextResponse.json(await getGenerationHistory(await createClient()), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "We couldn't load your generations." }, { status: 500 });
  }
}
