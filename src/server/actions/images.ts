"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import type { ApprovalStatus } from "@/lib/domain";
import { assetPaths, BUCKET, MAX_IMAGE_BYTES, sniffImageType } from "@/lib/images/validation";
import {
  approvalStatus, finalizeUploadSchema, id, ids, imageMetadataSchema, tagNames, uploadRequestSchema,
  type ImageMetadataForm,
} from "@/lib/schemas";
import { AppError, check, runAction, unwrap } from "@/server/action";
import { removeObjects } from "@/server/repositories/storage";

export type UploadTicket = {
  assetId: string;
  original: { path: string; token: string };
  thumbnail: { path: string; token: string };
};

/** Step 1 of an upload: the server picks the id and paths and signs two single-use upload URLs. */
export async function requestUpload(input: z.input<typeof uploadRequestSchema>): Promise<ActionResult<UploadTicket>> {
  return runAction(uploadRequestSchema, input, async ({ mimeType }, { db, user }) => {
    const assetId = crypto.randomUUID();
    const paths = assetPaths(user.id, assetId, mimeType);
    const bucket = db.storage.from(BUCKET);
    const [original, thumbnail] = await Promise.all([
      bucket.createSignedUploadUrl(paths.original), bucket.createSignedUploadUrl(paths.thumbnail),
    ]);
    if (original.error) throw original.error;
    if (thumbnail.error) throw thumbnail.error;
    return {
      assetId,
      original: { path: paths.original, token: original.data.token },
      thumbnail: { path: paths.thumbnail, token: thumbnail.data.token },
    };
  });
}

/** Step 2: verify what actually landed in storage, then register it. Bad files are removed. */
export async function finalizeUpload(input: z.input<typeof finalizeUploadSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(finalizeUploadSchema, input, async (data, { db, user }) => {
    const paths = assetPaths(user.id, data.assetId, data.mimeType);
    // Never clean up files that already belong to a registered image.
    const existing = await db.from("image_assets").select("id").eq("id", data.assetId).maybeSingle();
    check(existing);
    if (existing.data) return existing.data;

    try {
      const [original, thumbnail] = await Promise.all([
        inspectObject(db, paths.original), inspectObject(db, paths.thumbnail),
      ]);
      if (original.type !== data.mimeType || !thumbnail.type)
        throw new AppError("This file is not the image type it claims to be.");
      if (original.size > MAX_IMAGE_BYTES) throw new AppError("Images can be up to 25 MB.");

      const row = unwrap(
        await db.from("image_assets").insert({
          id: data.assetId,
          character_id: data.characterId,
          storage_path: paths.original,
          thumbnail_path: paths.thumbnail,
          file_name: data.fileName,
          mime_type: data.mimeType,
          size_bytes: original.size,
          width: data.width,
          height: data.height,
        }).select("id").single(),
      );
      if (data.collectionId) check(await db.from("collection_assets").insert({ collection_id: data.collectionId, asset_id: row.id }));
      return row;
    } catch (error) {
      const registered = await db.from("image_assets").select("id").eq("id", data.assetId).maybeSingle();
      if (!registered.data && !registered.error) await removeObjects(db, Object.values(paths));
      throw error;
    }
  });
}

async function inspectObject(db: Parameters<Parameters<typeof runAction>[2]>[1]["db"], path: string) {
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 60);
  if (error) throw new AppError("The upload did not finish. Try again.");
  const response = await fetch(data.signedUrl, { headers: { Range: "bytes=0-31" }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new AppError("The upload did not finish. Try again.");
  const head = new Uint8Array(await response.arrayBuffer());
  const size = Number(response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length"));
  return { type: sniffImageType(head), size };
}

export async function saveImageMetadata(imageId: string, form: ImageMetadataForm): Promise<ActionResult> {
  return runAction(z.object({ id, form: imageMetadataSchema }), { id: imageId, form }, async (input, { db }) => {
    const { tags, reference_asset_ids, provider, model_name, prompt, negative_prompt, seed, generated_at, ...asset } = input.form;

    if (asset.character_id) {
      // Outfits and identity versions only make sense for the image's own character.
      const [outfit, version] = await Promise.all([
        asset.outfit_id ? db.from("outfits").select("character_id").eq("id", asset.outfit_id).single() : null,
        asset.identity_version_id
          ? db.from("character_identity_versions").select("character_id").eq("id", asset.identity_version_id).single() : null,
      ]);
      if (outfit && unwrap(outfit).character_id !== asset.character_id) asset.outfit_id = null;
      if (version && unwrap(version).character_id !== asset.character_id) asset.identity_version_id = null;
    } else {
      asset.outfit_id = null;
      asset.identity_version_id = null;
    }

    unwrap(await db.from("image_assets").update(asset).eq("id", input.id).select("id").single());
    check(await db.from("image_generation_metadata").upsert({
      asset_id: input.id, provider, model_name, prompt, negative_prompt, seed, generated_at,
    }));
    check(await db.from("image_generation_references").delete().eq("asset_id", input.id));
    const references = reference_asset_ids.filter((r) => r !== input.id);
    if (references.length) {
      check(await db.from("image_generation_references").insert(
        references.map((reference_asset_id) => ({ asset_id: input.id, reference_asset_id })),
      ));
    }
    check(await db.rpc("set_entity_tags", { p_entity: "image", p_id: input.id, p_names: tags }));
    return undefined;
  });
}

export async function setImageFavorite(imageId: string, value: boolean): Promise<ActionResult> {
  return runAction(z.object({ id, value: z.boolean() }), { id: imageId, value }, async (input, { db }) => {
    unwrap(await db.from("image_assets").update({ is_favorite: input.value }).eq("id", input.id).select("id").single());
    return undefined;
  });
}

export async function setImageStatus(imageIds: string[], status: ApprovalStatus): Promise<ActionResult> {
  return runAction(z.object({ ids, status: approvalStatus }), { ids: imageIds, status }, async (input, { db }) => {
    if (input.status === "canonical") {
      const unassigned = await db.from("image_assets").select("id", { count: "exact", head: true })
        .in("id", input.ids).is("character_id", null);
      check(unassigned);
      if (unassigned.count) throw new AppError("Assign a character before promoting an image to canonical.");
    }
    check(await db.from("image_assets").update({ approval_status: input.status }).in("id", input.ids));
    return undefined;
  });
}

export async function tagImages(imageIds: string[], tags: string[]): Promise<ActionResult> {
  return runAction(z.object({ ids, tags: tagNames.min(1, "Add at least one tag.") }), { ids: imageIds, tags }, async (input, { db }) => {
    check(await db.rpc("add_image_tags", { p_asset_ids: input.ids, p_names: input.tags }));
    return undefined;
  });
}

export async function deleteImages(imageIds: string[]): Promise<ActionResult<{ deleted: number }>> {
  return runAction(ids, imageIds, async (input, { db }) => {
    const used = await db.from("identity_version_assets").select("asset_id").in("asset_id", input);
    const protectedCount = new Set(unwrap(used).map((u) => u.asset_id)).size;
    if (protectedCount) {
      throw new AppError(
        input.length === 1
          ? "This image is part of an identity version, so it cannot be deleted."
          : `${protectedCount} of these images ${protectedCount === 1 ? "is" : "are"} part of an identity version and cannot be deleted. Deselect and try again.`,
      );
    }
    const rows = unwrap(await db.from("image_assets").delete().in("id", input).select("storage_path,thumbnail_path"));
    await removeObjects(db, rows.flatMap((r) => [r.storage_path, r.thumbnail_path]));
    return { deleted: rows.length };
  });
}

/** Records the prompt an image was made with, leaving its other metadata alone. */
export async function attachPrompt(imageId: string, prompt: string, negative: string): Promise<ActionResult> {
  return runAction(
    z.object({ id, prompt: z.string().trim().min(1, "The prompt is empty.").max(20000), negative: z.string().trim().max(20000) }),
    { id: imageId, prompt, negative },
    async (input, { db }) => {
      check(await db.from("image_generation_metadata").upsert({
        asset_id: input.id, prompt: input.prompt, negative_prompt: input.negative || null,
      }));
      return undefined;
    },
  );
}
