"use server";

import { after } from "next/server";
import type { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { generationSchema } from "@/lib/schemas";
import { AppError, runAction, unwrap } from "@/server/action";
import { dailyLimit, getProviders } from "@/server/generation/config";
import { createDetachedClient, runGeneration } from "@/server/generation/run";

/** Tokens must outlive the longest generation, because the job cannot refresh them. */
const MIN_TOKEN_SECONDS = 6 * 60;

/** Reserves the images, starts the work, and returns at once. Progress is read from /api/generations. */
export async function startGeneration(input: z.input<typeof generationSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(generationSchema, input, async (data, { db, user }) => {
    const provider = getProviders().find((p) => p.id === data.provider);
    if (!provider) throw new AppError("That provider isn't set up on this server.");

    const [character, found] = await Promise.all([
      db.from("characters").select("id,status,current_identity_version_id").eq("id", data.characterId).single(),
      data.referenceIds.length ? db.from("image_assets").select("id,storage_path").in("id", data.referenceIds) : null,
    ]);
    const { current_identity_version_id, status } = unwrap(character);
    if (status === "archived") throw new AppError("Restore this character before generating images.");
    const references = found ? unwrap(found) : [];
    if (references.length !== data.referenceIds.length) throw new AppError("A reference image no longer exists. Remove it and try again.");
    // Keep the chosen order: providers weigh the first references most.
    references.sort((a, b) => data.referenceIds.indexOf(a.id) - data.referenceIds.indexOf(b.id));

    let { data: { session } } = await db.auth.getSession();
    if (session && (session.expires_at ?? 0) - Date.now() / 1000 < MIN_TOKEN_SECONDS)
      ({ data: { session } } = await db.auth.refreshSession());
    if (!session) throw new AppError("Your session has expired. Sign in again.");
    const detached = createDetachedClient(session.access_token);

    const jobId = unwrap(await db.rpc("start_generation", {
      p_character_id: data.characterId, p_provider: provider.id, p_model: provider.model,
      p_prompt: data.prompt, p_negative_prompt: data.negativePrompt, p_aspect_ratio: data.aspectRatio,
      p_quality: data.quality, p_image_count: data.count, p_daily_limit: dailyLimit(),
    }));
    after(() => runGeneration(detached, provider, {
      ...data, jobId, userId: user.id, references,
      // Without references there is nothing tying the result to the locked version.
      identityVersionId: references.length ? current_identity_version_id : null,
    }));
    return { id: jobId };
  });
}
