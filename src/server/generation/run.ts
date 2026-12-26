import "server-only";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { env } from "@/lib/env";
import { generatedAsset, type GenerationRequest, type ImageGenerationProvider } from "@/lib/generation";
import { assetPaths, BUCKET, MAX_IMAGE_BYTES, sniffImageType } from "@/lib/images/validation";
import type { Database } from "@/lib/supabase/database.types";
import type { Db } from "@/lib/supabase/server";
import { check } from "@/server/action";
import { removeObjects } from "@/server/repositories/storage";
import { ProviderError } from "./provider-error";

const PROVIDER_TIMEOUT_MS = 240_000;

export type GenerationJobInput = Omit<GenerationRequest, "references"> & {
  jobId: string;
  userId: string;
  characterId: string;
  identityVersionId: string | null;
  references: { id: string; storage_path: string }[];
};

/**
 * Acts as the user for the life of one access token. It never refreshes, because rotating the
 * refresh token after the response was sent would sign the browser out.
 */
export const createDetachedClient = (accessToken: string): Db =>
  createClient<Database>(env.supabaseUrl, env.supabaseKey, { accessToken: async () => accessToken });

/** Calls the provider and stores the results. Always settles the job, whatever goes wrong. */
export async function runGeneration(db: Db, provider: ImageGenerationProvider, input: GenerationJobInput): Promise<void> {
  const saved: string[] = [];
  let problem: string | undefined;
  try {
    const references = await Promise.all(input.references.map((r) => loadReference(db, r.storage_path)));
    const result = await provider.generate({ ...input, references }, AbortSignal.timeout(PROVIDER_TIMEOUT_MS));
    problem = result.problem;
    // One failed save must not discard the images that were already paid for.
    for (const outcome of await Promise.allSettled(result.images.map((image) => saveImage(db, provider, input, image)))) {
      if (outcome.status === "fulfilled") saved.push(outcome.value);
      else {
        console.error("Could not save a generated image", outcome.reason);
        problem = "Some images were generated but couldn't be saved.";
      }
    }
  } catch (error) {
    if (error instanceof ProviderError) problem = error.message;
    else if (error instanceof Error && error.name === "TimeoutError") problem = `${provider.label} took too long to answer. Try again.`;
    else {
      console.error("Generation failed", error);
      problem = "The images couldn't be generated. Try again in a moment.";
    }
  }
  const { error } = await db.rpc("finish_generation", { p_job_id: input.jobId, p_asset_ids: saved, p_error: problem });
  if (error) console.error("Could not finish generation job", input.jobId, error);
}

/** Providers disagree on formats (AVIF is unsupported), so references are sent as moderate-size JPEGs. */
async function loadReference(db: Db, path: string) {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error) throw new ProviderError("A reference image couldn't be read. Choose a different one.");
  const jpeg = await sharp(Buffer.from(await data.arrayBuffer())).rotate()
    .resize(1536, 1536, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: 92 }).toBuffer();
  return { data: jpeg, mimeType: "image/jpeg" };
}

async function saveImage(db: Db, provider: ImageGenerationProvider, input: GenerationJobInput, image: Buffer): Promise<string> {
  const mime = sniffImageType(image);
  if (!mime || image.length > MAX_IMAGE_BYTES) throw new Error("The provider returned an unusable file.");
  const { width, height } = await sharp(image).metadata();
  const thumbnail = await sharp(image).resize(720, 720, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();

  const assetId = crypto.randomUUID();
  const paths = assetPaths(input.userId, assetId, mime);
  const bucket = db.storage.from(BUCKET);
  try {
    const uploads = await Promise.all([
      bucket.upload(paths.original, image, { contentType: mime }),
      bucket.upload(paths.thumbnail, thumbnail, { contentType: "image/webp" }),
    ]);
    for (const { error } of uploads) if (error) throw error;
    check(await db.from("image_assets").insert({
      ...generatedAsset(input.characterId, input.identityVersionId),
      id: assetId, storage_path: paths.original, thumbnail_path: paths.thumbnail,
      file_name: `generated-${assetId.slice(0, 8)}.${paths.original.split(".").pop()}`,
      mime_type: mime, size_bytes: image.length, width, height,
    }));
  } catch (error) {
    await removeObjects(db, Object.values(paths));
    throw error;
  }

  // The image is safe now. Missing details are worth logging, not worth losing it over.
  const details = await Promise.all([
    db.from("image_generation_metadata").upsert({
      asset_id: assetId, provider: provider.label, model_name: provider.model, prompt: input.prompt,
      negative_prompt: input.negativePrompt || null, generated_at: new Date().toISOString(),
      provider_metadata: { aspect_ratio: input.aspectRatio, quality: input.quality, job_id: input.jobId },
    }),
    input.references.length
      ? db.from("image_generation_references").insert(input.references.map((r) => ({ asset_id: assetId, reference_asset_id: r.id })))
      : null,
  ]);
  for (const result of details) if (result?.error) console.error("Could not save generation details", result.error);
  return assetId;
}
