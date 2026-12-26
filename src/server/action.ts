import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { createClient, getUser, type Db, type SessionUser } from "@/lib/supabase/server";

/** An error whose message is written for the user. */
export class AppError extends Error {}

/** Unwraps a Supabase response, translating the database errors users can act on. */
export function unwrap<T>(result: { data: T; error: PostgrestError | null }): NonNullable<T> {
  if (result.error) throw toAppError(result.error);
  return result.data as NonNullable<T>;
}

export function check(result: { error: PostgrestError | null }): void {
  if (result.error) throw toAppError(result.error);
}

function toAppError(error: PostgrestError): Error {
  // P0001 is only raised by our own database rules, whose messages are user-facing.
  if (error.code === "P0001" || error.code === "P0002") return new AppError(error.message);
  if (error.code === "PGRST116") return new AppError("That item no longer exists.");
  if (error.code === "23503") {
    return new AppError(
      error.message.includes("snapshot_asset_in_use")
        ? "This image is part of an identity version, so it cannot be deleted."
        : "Something this refers to no longer exists. Refresh and try again.",
    );
  }
  if (error.code === "23505") return new AppError("That already exists.");
  return new Error(`Database error ${error.code}: ${error.message}`);
}

/** Every mutation goes through here: authenticate, validate, run, refresh. */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (data: z.output<S>, ctx: { db: Db; user: SessionUser }) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const user = await getUser();
    if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
    const data = await handler(parsed.data, { db: await createClient(), user });
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "That didn't work. Try again in a moment." };
  }
}
