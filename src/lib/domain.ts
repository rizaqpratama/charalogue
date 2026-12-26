import type { Database, Tables } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];
export type CharacterStatus = Enums["character_status"];
export type ApprovalStatus = Enums["approval_status"];
export type SheetSlot = Enums["sheet_slot"];
export type PromptCategory = Enums["prompt_category"];
export type RelationshipType = Enums["relationship_type"];

export type Character = Tables<"characters">;
export type Appearance = Tables<"character_appearance">;
export type IdentityVersion = Tables<"character_identity_versions">;

export const CHARACTER_STATUS: Record<CharacterStatus, string> = {
  draft: "Draft",
  in_development: "In Development",
  identity_locked: "Identity Locked",
  archived: "Archived",
};

export const APPROVAL_STATUS: Record<ApprovalStatus, string> = {
  canonical: "Canonical",
  approved: "Approved",
  unreviewed: "Unreviewed",
  rejected: "Rejected",
};
export const APPROVAL_STATUSES = Object.keys(APPROVAL_STATUS) as [ApprovalStatus, ...ApprovalStatus[]];

export const SHEET_SLOTS: Record<SheetSlot, string> = {
  face_closeup: "Face close-up",
  front: "Front view",
  three_quarter: "Three-quarter view",
  side: "Side view",
  back: "Back view",
  full_body: "Full-body reference",
  expressions: "Expression sheet",
  proportions: "Body proportions",
};

export const PROMPT_CATEGORIES: Record<PromptCategory, string> = {
  base_identity: "Base identity",
  facial_appearance: "Facial appearance",
  body_proportions: "Body proportions",
  outfit: "Outfit",
  pose: "Pose",
  expression: "Expression",
  environment: "Environment",
  lighting: "Lighting",
  camera: "Camera",
  photography_style: "Photography style",
  negative: "Negative prompt",
  composed: "Composed prompt",
};

export const RELATIONSHIP_TYPES: Record<RelationshipType, string> = {
  friend: "Friend",
  family: "Family",
  romantic: "Romantic interest",
  colleague: "Colleague",
  rival: "Rival",
  custom: "Custom",
};

export const OUTFIT_OCCASIONS = [
  "Casual", "Formal", "Office", "Traditional", "Sportswear", "Evening wear", "Vacation", "Modest fashion",
] as const;

export const APPEARANCE_FIELDS = [
  { key: "face_shape", label: "Face shape", placeholder: "Oval, soft jawline" },
  { key: "eye_shape", label: "Eye shape", placeholder: "Almond, slightly upturned" },
  { key: "eye_color", label: "Eye color", placeholder: "Dark hazel" },
  { key: "eyebrows", label: "Eyebrows", placeholder: "Straight, medium thickness" },
  { key: "nose", label: "Nose", placeholder: "Narrow bridge, rounded tip" },
  { key: "lips", label: "Lips", placeholder: "Full lower lip" },
  { key: "skin_tone", label: "Skin tone", placeholder: "Warm olive" },
  { key: "hair_color", label: "Hair color", placeholder: "Black with a silver streak" },
  { key: "hair_length", label: "Hair length", placeholder: "Shoulder length" },
  { key: "hairstyle", label: "Hairstyle", placeholder: "Loose waves, side part" },
  { key: "body_build", label: "Body build", placeholder: "Lean, athletic" },
  { key: "body_proportions", label: "Body proportions", placeholder: "Long legs, narrow shoulders" },
  { key: "distinguishing_features", label: "Distinguishing features", placeholder: "Small scar through left eyebrow" },
] as const;
export type AppearanceKey = (typeof APPEARANCE_FIELDS)[number]["key"];
export type AppearanceValues = Record<AppearanceKey, string | null> & { custom_attributes: unknown };

/** JSONB custom attributes are stored as a flat string map. */
export function toAttributes(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, String(v ?? "")]));
}

export const labelOptions = <K extends string>(map: Record<K, string>) =>
  (Object.entries(map) as [K, string][]).map(([value, label]) => ({ value, label }));

export const imageTitle = (image: { title: string | null; file_name: string }) => image.title || image.file_name;
