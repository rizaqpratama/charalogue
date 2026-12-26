import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/client";
import { finalizeUpload, requestUpload } from "@/server/actions/images";
import { BUCKET, validateImageFile, type ImageMime } from "./validation";

const THUMBNAIL_EDGE = 720;

async function prepare(file: File) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This file couldn't be read as an image.");
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, THUMBNAIL_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const thumbnail = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.84));
  if (!thumbnail) throw new Error("This image is too large to process.");
  return { width, height, thumbnail };
}

const unwrap = <T,>(result: ActionResult<T>): T => {
  if (!result.ok) throw new Error(result.error);
  return result.data;
};

/** Sends the original and a thumbnail straight to storage, then registers the image. Returns its id. */
export async function uploadImage(file: File, target: { characterId?: string | null; collectionId?: string | null }) {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);
  const mimeType = file.type as ImageMime;
  const { width, height, thumbnail } = await prepare(file);
  const ticket = unwrap(await requestUpload({ mimeType, size: file.size }));

  const bucket = createClient().storage.from(BUCKET);
  const results = await Promise.all([
    bucket.uploadToSignedUrl(ticket.original.path, ticket.original.token, file, { contentType: mimeType }),
    bucket.uploadToSignedUrl(ticket.thumbnail.path, ticket.thumbnail.token, thumbnail, { contentType: thumbnail.type }),
  ]);
  if (results.some((r) => r.error)) throw new Error("The upload was interrupted. Try again.");

  return unwrap(await finalizeUpload({
    assetId: ticket.assetId, mimeType, fileName: file.name, width, height,
    characterId: target.characterId ?? null, collectionId: target.collectionId ?? null,
  })).id;
}
