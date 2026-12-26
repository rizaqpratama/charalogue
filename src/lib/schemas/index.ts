import { z } from "zod";
import {
  APPEARANCE_FIELDS, APPROVAL_STATUSES, OUTFIT_OCCASIONS, PROMPT_CATEGORIES, RELATIONSHIP_TYPES, SHEET_SLOTS,
  type AppearanceKey, type PromptCategory, type RelationshipType, type SheetSlot,
} from "@/lib/domain";
import { ASPECT_RATIOS, MAX_IMAGES_PER_REQUEST, MAX_REFERENCES, QUALITIES } from "@/lib/generation/types";
import { IMAGE_MIMES, MAX_IMAGE_BYTES } from "@/lib/images/validation";

/*
 * One schema per form, shared by the browser and the server. Inputs are the raw form values;
 * outputs are database-ready (blank strings become null). Server actions always re-parse.
 */
const enumKeys = <K extends string>(map: Record<K, string>) => z.enum(Object.keys(map) as [K, ...K[]]);

export const id = z.uuid();
export const ids = z.array(id).min(1).max(100, "Select up to 100 images at a time.");
const nullableId = z.union([id, z.literal("")]).transform((v) => v || null);
const name = (max = 120) => z.string().trim().min(1, "Enter a name.").max(max, `Use ${max} characters or fewer.`);
const text = (max = 5000) =>
  z.string().trim().max(max, `Use ${max} characters or fewer.`).transform((v) => v || null);
const measurement = (max: number) =>
  z.string().trim()
    .refine((v) => v === "" || (/^\d+(\.\d)?$/.test(v) && +v > 0 && +v <= max), `Enter a number up to ${max}.`)
    .transform((v) => (v ? Number(v) : null));

export const tagNames = z.array(z.string().trim().min(1).max(40, "Tags can be up to 40 characters.")).max(30, "Use 30 tags or fewer.");

/** Edited as rows, stored as an object. */
export const attributeRows = z
  .array(z.object({ key: z.string().trim().max(60), value: z.string().trim().max(1000) }))
  .max(50)
  .superRefine((rows, ctx) => {
    const seen = new Set<string>();
    rows.forEach((row, i) => {
      if (!row.key && row.value) ctx.addIssue({ code: "custom", path: [i, "key"], message: "Name this attribute." });
      if (row.key && seen.has(row.key.toLowerCase()))
        ctx.addIssue({ code: "custom", path: [i, "key"], message: "This name is already used." });
      seen.add(row.key.toLowerCase());
    });
  })
  .transform((rows) => Object.fromEntries(rows.filter((r) => r.key).map((r) => [r.key, r.value])));

export const characterSchema = z.object({
  name: name(),
  alias: text(120),
  short_description: text(280),
  date_of_birth: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
  fictional_age: text(60),
  gender: text(60),
  nationality: text(80),
  occupation: text(120),
  height_cm: measurement(1000),
  weight_kg: measurement(2000),
  personality: text(),
  mbti: z.string().trim().toUpperCase()
    .refine((v) => v === "" || /^[EI][SN][TF][JP]$/.test(v), "Use a four-letter type such as INFJ.")
    .transform((v) => v || null),
  biography: text(10000),
  backstory: text(20000),
  interests: text(2000),
  likes: text(2000),
  dislikes: text(2000),
  universe_ids: z.array(id).max(50),
  tags: tagNames,
  custom_attributes: attributeRows,
});
export type CharacterForm = z.input<typeof characterSchema>;

const appearanceShape = Object.fromEntries(APPEARANCE_FIELDS.map((f) => [f.key, text(500)])) as Record<
  AppearanceKey, ReturnType<typeof text>
>;
export const appearanceSchema = z.object({ ...appearanceShape, custom_attributes: attributeRows });
export type AppearanceForm = z.input<typeof appearanceSchema>;

export const identityPromptSchema = z.object({ base_identity_prompt: z.string().trim().max(10000) });

export const uploadRequestSchema = z.object({
  mimeType: z.enum(IMAGE_MIMES),
  size: z.number().int().positive().max(MAX_IMAGE_BYTES),
});
export const finalizeUploadSchema = z.object({
  assetId: id,
  mimeType: z.enum(IMAGE_MIMES),
  fileName: z.string().trim().min(1).transform((v) => v.slice(0, 255)),
  width: z.number().int().positive().max(100_000),
  height: z.number().int().positive().max(100_000),
  characterId: id.nullable(),
  collectionId: id.nullable(),
});

export const imageMetadataSchema = z.object({
  character_id: nullableId,
  title: text(200),
  description: text(),
  scene: text(500),
  location: text(200),
  outfit: text(500),
  outfit_id: nullableId,
  pose: text(500),
  expression: text(200),
  lighting: text(500),
  camera_angle: text(200),
  art_style: text(200),
  identity_version_id: nullableId,
  provider: text(100),
  model_name: text(200),
  prompt: text(20000),
  negative_prompt: text(20000),
  seed: text(100),
  generated_at: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
  reference_asset_ids: z.array(id).max(30),
  tags: tagNames,
});
export type ImageMetadataForm = z.input<typeof imageMetadataSchema>;

export const approvalStatus = z.enum(APPROVAL_STATUSES);

export const promptSchema = z.object({
  name: name(),
  category: enumKeys<PromptCategory>(PROMPT_CATEGORIES),
  character_id: nullableId,
  content: z.string().trim().min(1, "Write the prompt text.").max(20000),
  negative_content: z.string().trim().max(20000),
  tags: tagNames,
});
export type PromptForm = z.input<typeof promptSchema>;

export const universeSchema = z.object({
  name: name(),
  genre: text(120),
  description: text(),
  worldbuilding_notes: text(50000),
});
export const locationSchema = z.object({ name: name(), description: text() });
export const eventSchema = z.object({ title: name(160), date_label: text(80), description: text() });
export const relationshipSchema = z
  .object({
    from_character_id: z.uuid("Choose a character."),
    to_character_id: z.uuid("Choose a character."),
    type: enumKeys<RelationshipType>(RELATIONSHIP_TYPES),
    custom_label: text(60),
    notes: text(1000),
  })
  .refine((v) => v.from_character_id !== v.to_character_id, {
    path: ["to_character_id"], message: "Choose two different characters.",
  })
  .refine((v) => v.type !== "custom" || v.custom_label, { path: ["custom_label"], message: "Describe the relationship." });
export type RelationshipForm = z.input<typeof relationshipSchema>;

export const wardrobeItemSchema = z.object({
  character_id: z.uuid("Choose a character."),
  name: name(),
  category: z.string().trim().max(60),
  description: text(),
  color: text(120),
  material: text(120),
  style: text(120),
  accessories: text(500),
  outfit_prompt: text(),
  image_ids: z.array(id).max(20),
});
export type WardrobeItemForm = z.input<typeof wardrobeItemSchema>;

export const outfitSchema = z.object({
  character_id: z.uuid("Choose a character."),
  name: name(),
  occasion: z.enum(OUTFIT_OCCASIONS),
  description: text(),
  item_ids: z.array(id).min(1, "Choose at least one item.").max(30),
});
export type OutfitForm = z.input<typeof outfitSchema>;

export const collectionSchema = z.object({ name: name(), description: text(1000) });
export const sheetSlot = enumKeys<SheetSlot>(SHEET_SLOTS);

export const email = z.email("Enter a valid email address.").trim();
export const password = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });
export const signupSchema = z.object({ display_name: name(80), email, password });
export const profileSchema = z.object({ display_name: name(80) });

// Generation ------------------------------------------------------------------------

export const generationSchema = z.object({
  characterId: z.uuid("Choose a character."),
  provider: z.enum(["google", "openai"]),
  prompt: z.string().trim().min(1, "Write a prompt.").max(20000, "Use 20,000 characters or fewer."),
  negativePrompt: z.string().trim().max(5000, "Use 5,000 characters or fewer."),
  referenceIds: z.array(id).max(MAX_REFERENCES, `Use up to ${MAX_REFERENCES} references.`).transform((v) => [...new Set(v)]),
  aspectRatio: enumKeys(ASPECT_RATIOS),
  quality: enumKeys(QUALITIES),
  count: z.number().int().min(1).max(MAX_IMAGES_PER_REQUEST),
});
