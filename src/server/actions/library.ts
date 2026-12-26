"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import {
  collectionSchema, eventSchema, id, ids, locationSchema, outfitSchema, promptSchema, relationshipSchema, universeSchema,
  wardrobeItemSchema, type OutfitForm, type PromptForm, type RelationshipForm, type WardrobeItemForm,
} from "@/lib/schemas";
import type { Tables } from "@/lib/supabase/database.types";
import { check, runAction, unwrap } from "@/server/action";

const withId = <S extends z.ZodType>(form: S) => z.object({ id: id.nullable(), form });

// Prompts --------------------------------------------------------------------------

export async function savePrompt(promptId: string | null, form: PromptForm): Promise<ActionResult<{ id: string }>> {
  return runAction(withId(promptSchema), { id: promptId, form }, async (input, { db }) => {
    const { tags, ...fields } = input.form;
    const row = input.id
      ? unwrap(await db.from("prompt_templates").update(fields).eq("id", input.id).select("id").single())
      : unwrap(await db.from("prompt_templates").insert(fields).select("id").single());
    check(await db.rpc("set_entity_tags", { p_entity: "prompt", p_id: row.id, p_names: tags }));
    return row;
  });
}

export async function setPromptFavorite(promptId: string, value: boolean): Promise<ActionResult> {
  return runAction(z.object({ id, value: z.boolean() }), { id: promptId, value }, async (input, { db }) => {
    unwrap(await db.from("prompt_templates").update({ is_favorite: input.value }).eq("id", input.id).select("id").single());
    return undefined;
  });
}

export async function deletePrompt(promptId: string): Promise<ActionResult> {
  return runAction(id, promptId, async (input, { db }) => {
    unwrap(await db.from("prompt_templates").delete().eq("id", input).select("id").single());
    return undefined;
  });
}

export async function getPromptVersions(promptId: string): Promise<ActionResult<Tables<"prompt_versions">[]>> {
  return runAction(id, promptId, async (input, { db }) =>
    unwrap(await db.from("prompt_versions").select("*").eq("template_id", input).order("version_number", { ascending: false })));
}

/** Restoring writes the old text as a new version, so history only ever grows. */
export async function restorePromptVersion(versionId: string): Promise<ActionResult> {
  return runAction(id, versionId, async (input, { db }) => {
    const version = unwrap(await db.from("prompt_versions").select("*").eq("id", input).single());
    unwrap(
      await db.from("prompt_templates").update({ content: version.content, negative_content: version.negative_content })
        .eq("id", version.template_id).select("id").single(),
    );
    return undefined;
  });
}

// Universes ----------------------------------------------------------------------------

export async function saveUniverse(universeId: string | null, form: z.input<typeof universeSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(withId(universeSchema), { id: universeId, form }, async (input, { db }) =>
    input.id
      ? unwrap(await db.from("universes").update(input.form).eq("id", input.id).select("id").single())
      : unwrap(await db.from("universes").insert(input.form).select("id").single()));
}

export async function setUniverseCover(universeId: string, assetId: string | null): Promise<ActionResult> {
  return runAction(z.object({ id, assetId: id.nullable() }), { id: universeId, assetId }, async (input, { db }) => {
    unwrap(await db.from("universes").update({ cover_asset_id: input.assetId }).eq("id", input.id).select("id").single());
    return undefined;
  });
}

export async function deleteUniverse(universeId: string): Promise<ActionResult> {
  return runAction(id, universeId, async (input, { db }) => {
    unwrap(await db.from("universes").delete().eq("id", input).select("id").single());
    return undefined;
  });
}

export async function setUniverseMember(universeId: string, characterId: string, member: boolean): Promise<ActionResult> {
  return runAction(
    z.object({ universe_id: id, character_id: id, member: z.boolean() }),
    { universe_id: universeId, character_id: characterId, member },
    async ({ member: add, ...keys }, { db }) => {
      check(add
        ? await db.from("universe_characters").upsert(keys, { ignoreDuplicates: true })
        : await db.from("universe_characters").delete().match(keys));
      return undefined;
    },
  );
}

export async function saveLocation(
  universeId: string, locationId: string | null, form: z.input<typeof locationSchema>,
): Promise<ActionResult> {
  return runAction(withId(locationSchema).extend({ universeId: id }), { id: locationId, form, universeId }, async (input, { db }) => {
    if (input.id) unwrap(await db.from("universe_locations").update(input.form).eq("id", input.id).select("id").single());
    else check(await db.from("universe_locations").insert({ ...input.form, universe_id: input.universeId }));
    return undefined;
  });
}

export async function deleteLocation(locationId: string): Promise<ActionResult> {
  return runAction(id, locationId, async (input, { db }) => {
    check(await db.from("universe_locations").delete().eq("id", input));
    return undefined;
  });
}

export async function saveEvent(
  universeId: string, eventId: string | null, form: z.input<typeof eventSchema>,
): Promise<ActionResult> {
  return runAction(withId(eventSchema).extend({ universeId: id }), { id: eventId, form, universeId }, async (input, { db }) => {
    if (input.id) {
      unwrap(await db.from("universe_events").update(input.form).eq("id", input.id).select("id").single());
      return undefined;
    }
    const last = unwrap(
      await db.from("universe_events").select("position").eq("universe_id", input.universeId)
        .order("position", { ascending: false }).limit(1),
    )[0];
    check(await db.from("universe_events").insert({
      ...input.form, universe_id: input.universeId, position: (last?.position ?? -1) + 1,
    }));
    return undefined;
  });
}

export async function reorderEvents(universeId: string, eventIds: string[]): Promise<ActionResult> {
  return runAction(z.object({ universeId: id, ids }), { universeId, ids: eventIds }, async (input, { db }) => {
    const results = await Promise.all(input.ids.map((eventId, position) =>
      db.from("universe_events").update({ position }).eq("id", eventId).eq("universe_id", input.universeId)));
    results.forEach(check);
    return undefined;
  });
}

export async function deleteEvent(eventId: string): Promise<ActionResult> {
  return runAction(id, eventId, async (input, { db }) => {
    check(await db.from("universe_events").delete().eq("id", input));
    return undefined;
  });
}

export async function saveRelationship(relationshipId: string | null, form: RelationshipForm): Promise<ActionResult> {
  return runAction(withId(relationshipSchema), { id: relationshipId, form }, async (input, { db }) => {
    const fields = { ...input.form, custom_label: input.form.type === "custom" ? input.form.custom_label : null };
    if (input.id) unwrap(await db.from("character_relationships").update(fields).eq("id", input.id).select("id").single());
    else check(await db.from("character_relationships").insert(fields));
    return undefined;
  });
}

export async function deleteRelationship(relationshipId: string): Promise<ActionResult> {
  return runAction(id, relationshipId, async (input, { db }) => {
    check(await db.from("character_relationships").delete().eq("id", input));
    return undefined;
  });
}

// Wardrobe ----------------------------------------------------------------------------------

export async function saveWardrobeItem(itemId: string | null, form: WardrobeItemForm): Promise<ActionResult> {
  return runAction(withId(wardrobeItemSchema), { id: itemId, form }, async (input, { db }) => {
    const { image_ids, ...fields } = input.form;
    const row = input.id
      ? unwrap(await db.from("wardrobe_items").update(fields).eq("id", input.id).select("id").single())
      : unwrap(await db.from("wardrobe_items").insert(fields).select("id").single());
    check(await db.from("wardrobe_item_images").delete().eq("item_id", row.id));
    if (image_ids.length)
      check(await db.from("wardrobe_item_images").insert(image_ids.map((asset_id) => ({ item_id: row.id, asset_id }))));
    return undefined;
  });
}

export async function deleteWardrobeItem(itemId: string): Promise<ActionResult> {
  return runAction(id, itemId, async (input, { db }) => {
    unwrap(await db.from("wardrobe_items").delete().eq("id", input).select("id").single());
    return undefined;
  });
}

export async function saveOutfit(outfitId: string | null, form: OutfitForm): Promise<ActionResult> {
  return runAction(withId(outfitSchema), { id: outfitId, form }, async (input, { db }) => {
    const { item_ids, ...fields } = input.form;
    const row = input.id
      ? unwrap(await db.from("outfits").update(fields).eq("id", input.id).select("id").single())
      : unwrap(await db.from("outfits").insert(fields).select("id").single());
    check(await db.rpc("set_outfit_items", { p_outfit_id: row.id, p_item_ids: item_ids }));
    return undefined;
  });
}

export async function deleteOutfit(outfitId: string): Promise<ActionResult> {
  return runAction(id, outfitId, async (input, { db }) => {
    unwrap(await db.from("outfits").delete().eq("id", input).select("id").single());
    return undefined;
  });
}

// Collections ---------------------------------------------------------------------------------

export async function saveCollection(
  collectionId: string | null, form: z.input<typeof collectionSchema>,
): Promise<ActionResult<{ id: string }>> {
  return runAction(withId(collectionSchema), { id: collectionId, form }, async (input, { db }) =>
    input.id
      ? unwrap(await db.from("collections").update(input.form).eq("id", input.id).select("id").single())
      : unwrap(await db.from("collections").insert(input.form).select("id").single()));
}

export async function deleteCollection(collectionId: string): Promise<ActionResult> {
  return runAction(id, collectionId, async (input, { db }) => {
    unwrap(await db.from("collections").delete().eq("id", input).select("id").single());
    return undefined;
  });
}

export async function addToCollection(collectionId: string, imageIds: string[]): Promise<ActionResult> {
  return runAction(z.object({ id, ids }), { id: collectionId, ids: imageIds }, async (input, { db }) => {
    check(await db.from("collection_assets").upsert(
      input.ids.map((asset_id) => ({ collection_id: input.id, asset_id })), { ignoreDuplicates: true },
    ));
    return undefined;
  });
}

export async function removeFromCollection(collectionId: string, imageIds: string[]): Promise<ActionResult> {
  return runAction(z.object({ id, ids }), { id: collectionId, ids: imageIds }, async (input, { db }) => {
    check(await db.from("collection_assets").delete().eq("collection_id", input.id).in("asset_id", input.ids));
    return undefined;
  });
}
