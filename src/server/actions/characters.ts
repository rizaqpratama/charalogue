"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import {
  appearanceSchema, characterSchema, id, ids, identityPromptSchema, sheetSlot,
  type AppearanceForm, type CharacterForm,
} from "@/lib/schemas";
import type { SheetSlot } from "@/lib/domain";
import { AppError, check, runAction, unwrap } from "@/server/action";
import { removeObjects } from "@/server/repositories/storage";

export async function saveCharacter(characterId: string | null, form: CharacterForm): Promise<ActionResult<{ id: string }>> {
  return runAction(z.object({ id: id.nullable(), form: characterSchema }), { id: characterId, form }, async (input, { db }) => {
    const { universe_ids, tags, ...fields } = input.form;
    const row = input.id
      ? unwrap(await db.from("characters").update(fields).eq("id", input.id).select("id").single())
      : unwrap(await db.from("characters").insert(fields).select("id").single());
    check(await db.rpc("set_entity_tags", { p_entity: "character", p_id: row.id, p_names: tags }));
    check(await db.rpc("set_character_universes", { p_character_id: row.id, p_universe_ids: universe_ids }));
    return row;
  });
}

export async function saveAppearance(characterId: string, form: AppearanceForm): Promise<ActionResult> {
  return runAction(z.object({ id, form: appearanceSchema }), { id: characterId, form }, async (input, { db }) => {
    unwrap(await db.from("character_appearance").update(input.form).eq("character_id", input.id).select("character_id").single());
    return undefined;
  });
}

export async function saveIdentityPrompt(characterId: string, form: { base_identity_prompt: string }): Promise<ActionResult> {
  return runAction(z.object({ id, form: identityPromptSchema }), { id: characterId, form }, async (input, { db }) => {
    unwrap(await db.from("characters").update(input.form).eq("id", input.id).select("id").single());
    return undefined;
  });
}

export async function setCharacterFavorite(characterId: string, value: boolean): Promise<ActionResult> {
  return runAction(z.object({ id, value: z.boolean() }), { id: characterId, value }, async (input, { db }) => {
    unwrap(await db.from("characters").update({ is_favorite: input.value }).eq("id", input.id).select("id").single());
    return undefined;
  });
}

/** Draft and In Development are set by hand; locking and archiving have their own actions. */
export async function setCharacterStatus(characterId: string, status: "draft" | "in_development"): Promise<ActionResult> {
  return runAction(z.object({ id, status: z.enum(["draft", "in_development"]) }), { id: characterId, status }, async (input, { db }) => {
    const row = await db.from("characters").update({ status: input.status }).eq("id", input.id)
      .is("current_identity_version_id", null).select("id").maybeSingle();
    if (!unwrapMaybe(row)) throw new AppError("This identity is locked. Start a new revision first.");
    return undefined;
  });
}

function unwrapMaybe<T>(result: Parameters<typeof unwrap<T>>[0]): T | null {
  check(result);
  return result.data;
}

export async function setCharacterArchived(characterId: string, archived: boolean): Promise<ActionResult> {
  return runAction(z.object({ id, archived: z.boolean() }), { id: characterId, archived }, async (input, { db }) => {
    const current = unwrap(await db.from("characters").select("current_identity_version_id").eq("id", input.id).single());
    const status = input.archived ? "archived" : current.current_identity_version_id ? "identity_locked" : "in_development";
    check(await db.from("characters").update({ status }).eq("id", input.id));
    return undefined;
  });
}

export async function duplicateCharacter(characterId: string): Promise<ActionResult<{ id: string }>> {
  return runAction(id, characterId, async (input, { db }) => ({
    id: unwrap(await db.rpc("duplicate_character", { p_character_id: input })),
  }));
}

export async function deleteCharacter(characterId: string): Promise<ActionResult> {
  return runAction(id, characterId, async (input, { db }) => {
    const paths: string[] = [];
    for (let from = 0; ; from += 1000) {
      const rows = unwrap(
        await db.from("image_assets").select("storage_path,thumbnail_path").eq("character_id", input)
          .order("id").range(from, from + 999),
      );
      paths.push(...rows.flatMap((r) => [r.storage_path, r.thumbnail_path]));
      if (rows.length < 1000) break;
    }
    unwrap(await db.from("characters").delete().eq("id", input).select("id").single());
    await removeObjects(db, paths);
    return undefined;
  });
}

export async function setCharacterImage(
  characterId: string, role: "cover" | "portrait", assetId: string | null,
): Promise<ActionResult> {
  return runAction(
    z.object({ id, role: z.enum(["cover", "portrait"]), assetId: id.nullable() }),
    { id: characterId, role, assetId },
    async (input, { db }) => {
      const patch = input.role === "cover" ? { cover_asset_id: input.assetId } : { portrait_asset_id: input.assetId };
      unwrap(await db.from("characters").update(patch).eq("id", input.id).select("id").single());
      return undefined;
    },
  );
}

// Identity ---------------------------------------------------------------------

export async function lockIdentity(input: { characterId: string; assetIds: string[]; notes: string }): Promise<ActionResult<{ id: string }>> {
  return runAction(
    z.object({ characterId: id, assetIds: ids, notes: z.string().trim().max(4000) }), input,
    async (data, { db }) => ({
      id: unwrap(await db.rpc("lock_character_identity", {
        p_character_id: data.characterId, p_asset_ids: data.assetIds, p_revision_notes: data.notes,
      })),
    }),
  );
}

/** Reopens the identity for editing. Existing versions are untouched. */
export async function startIdentityRevision(characterId: string): Promise<ActionResult> {
  return runAction(id, characterId, async (input, { db }) => {
    unwrap(
      await db.from("characters").update({ status: "in_development", current_identity_version_id: null })
        .eq("id", input).select("id").single(),
    );
    return undefined;
  });
}

export async function saveRevisionNotes(versionId: string, notes: string): Promise<ActionResult> {
  return runAction(z.object({ id, notes: z.string().trim().max(4000) }), { id: versionId, notes }, async (input, { db }) => {
    unwrap(await db.from("character_identity_versions").update({ revision_notes: input.notes }).eq("id", input.id).select("id").single());
    return undefined;
  });
}

// Character sheets -----------------------------------------------------------------

export async function createSheet(characterId: string, name: string): Promise<ActionResult<{ id: string }>> {
  return runAction(
    z.object({ id, name: z.string().trim().min(1, "Name this version.").max(120) }), { id: characterId, name },
    async (input, { db }) => {
      const latest = unwrap(
        await db.from("character_sheets").select("version_number").eq("character_id", input.id)
          .order("version_number", { ascending: false }).limit(1),
      )[0];
      return unwrap(
        await db.from("character_sheets").insert({
          character_id: input.id, name: input.name, version_number: (latest?.version_number ?? 0) + 1, is_active: !latest,
        }).select("id").single(),
      );
    },
  );
}

export async function renameSheet(sheetId: string, name: string): Promise<ActionResult> {
  return runAction(
    z.object({ id, name: z.string().trim().min(1, "Name this version.").max(120) }), { id: sheetId, name },
    async (input, { db }) => {
      unwrap(await db.from("character_sheets").update({ name: input.name }).eq("id", input.id).select("id").single());
      return undefined;
    },
  );
}

export async function activateSheet(sheetId: string): Promise<ActionResult> {
  return runAction(id, sheetId, async (input, { db }) => {
    check(await db.rpc("activate_character_sheet", { p_sheet_id: input }));
    return undefined;
  });
}

export async function deleteSheet(sheetId: string): Promise<ActionResult> {
  return runAction(id, sheetId, async (input, { db }) => {
    const removed = unwrap(await db.from("character_sheets").delete().eq("id", input).select("character_id,is_active").single());
    if (removed.is_active) {
      const next = unwrap(
        await db.from("character_sheets").select("id").eq("character_id", removed.character_id)
          .order("version_number", { ascending: false }).limit(1),
      )[0];
      if (next) check(await db.rpc("activate_character_sheet", { p_sheet_id: next.id }));
    }
    return undefined;
  });
}

export async function setSheetImage(
  sheetId: string, slot: SheetSlot | "full_sheet", assetId: string | null,
): Promise<ActionResult> {
  return runAction(
    z.object({ id, slot: z.union([sheetSlot, z.literal("full_sheet")]), assetId: id.nullable() }),
    { id: sheetId, slot, assetId },
    async (input, { db }) => {
      if (input.slot === "full_sheet") {
        unwrap(await db.from("character_sheets").update({ full_sheet_asset_id: input.assetId }).eq("id", input.id).select("id").single());
      } else if (input.assetId) {
        check(await db.from("character_sheet_slots").upsert({ sheet_id: input.id, slot: input.slot, asset_id: input.assetId }));
      } else {
        check(await db.from("character_sheet_slots").delete().eq("sheet_id", input.id).eq("slot", input.slot));
      }
      return undefined;
    },
  );
}
