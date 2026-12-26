import { APPEARANCE_FIELDS, toAttributes, type AppearanceValues, type PromptCategory } from "@/lib/domain";
import { resolveTemplate, type TemplateContext } from "./template";

export type ComponentId =
  | "identity" | "appearance" | "outfit" | "pose" | "expression"
  | "environment" | "lighting" | "camera" | "style" | "negative";

export type PromptComponent = { id: ComponentId; enabled: boolean; content: string };

export const COMPONENTS: Record<ComponentId, { label: string; category: PromptCategory; alsoFrom?: PromptCategory[]; placeholder: string }> = {
  identity: { label: "Character identity", category: "base_identity", placeholder: "Who this is, in one or two sentences" },
  appearance: { label: "Appearance", category: "facial_appearance", alsoFrom: ["body_proportions"], placeholder: "Face, hair, build" },
  outfit: { label: "Outfit", category: "outfit", placeholder: "Charcoal linen suit, open collar" },
  pose: { label: "Pose", category: "pose", placeholder: "Leaning on a railing, weight on one leg" },
  expression: { label: "Expression", category: "expression", placeholder: "Quiet half-smile, eyes off camera" },
  environment: { label: "Environment", category: "environment", placeholder: "Rain-soaked night market" },
  lighting: { label: "Lighting", category: "lighting", placeholder: "Soft window light from the left" },
  camera: { label: "Camera settings", category: "camera", placeholder: "85mm, f/1.8, eye level" },
  style: { label: "Visual style", category: "photography_style", placeholder: "Editorial photography, muted palette" },
  negative: { label: "Negative prompt", category: "negative", placeholder: "Extra fingers, watermark, text" },
};

export const defaultComponents = (): PromptComponent[] =>
  (Object.keys(COMPONENTS) as ComponentId[]).map((id) => ({
    id,
    enabled: true,
    content:
      id === "identity" ? "{{character.identity_prompt}}"
      : id === "appearance" ? "{{character.appearance}}"
      : id === "outfit" ? "{{outfit.description}}"
      : id === "environment" ? "{{scene.description}}"
      : "",
  }));

export type ComposerCharacter = {
  name: string;
  alias: string | null;
  fictional_age: string | null;
  gender: string | null;
  nationality: string | null;
  occupation: string | null;
  height_cm: number | null;
  personality: string | null;
  base_identity_prompt: string;
  appearance: AppearanceValues | null;
};

export function describeAppearance(appearance: AppearanceValues | null): string {
  if (!appearance) return "";
  const parts = APPEARANCE_FIELDS.flatMap(({ key, label }) => {
    const value = appearance[key]?.trim();
    return value ? [`${label.toLowerCase()}: ${value}`] : [];
  });
  const custom = Object.entries(toAttributes(appearance.custom_attributes)).map(([k, v]) => `${k.toLowerCase()}: ${v}`);
  return [...parts, ...custom].join(", ");
}

export function buildContext(input: {
  character: ComposerCharacter | null;
  outfitDescription: string;
  sceneDescription: string;
}): TemplateContext {
  const c = input.character;
  return {
    "character.name": c?.name,
    "character.alias": c?.alias,
    "character.age": c?.fictional_age,
    "character.gender": c?.gender,
    "character.nationality": c?.nationality,
    "character.occupation": c?.occupation,
    "character.height": c?.height_cm ? `${c.height_cm} cm` : null,
    "character.personality": c?.personality,
    "character.appearance": describeAppearance(c?.appearance ?? null),
    "character.identity_prompt": c?.base_identity_prompt,
    "outfit.description": input.outfitDescription,
    "scene.description": input.sceneDescription,
  };
}

export const TEMPLATE_VARIABLES = Object.keys(
  buildContext({ character: null, outfitDescription: "", sceneDescription: "" }),
);

export type ComposedPrompt = { positive: string; negative: string; missing: string[] };

/** Joins enabled components in order. The negative prompt is always returned separately. */
export function composePrompt(components: PromptComponent[], context: TemplateContext): ComposedPrompt {
  const missing = new Set<string>();
  const render = (list: PromptComponent[]) =>
    list
      .filter((c) => c.enabled && c.content.trim())
      .map((c) => {
        const result = resolveTemplate(c.content.trim(), context);
        result.missing.forEach((name) => missing.add(name));
        return result.text;
      })
      .join("\n\n");

  return {
    positive: render(components.filter((c) => c.id !== "negative")),
    negative: render(components.filter((c) => c.id === "negative")),
    missing: [...missing],
  };
}

/** The unresolved text, so a saved template keeps its variables. */
export const composeTemplate = (components: PromptComponent[]): { content: string; negative: string } => {
  const join = (list: PromptComponent[]) =>
    list.filter((c) => c.enabled && c.content.trim()).map((c) => c.content.trim()).join("\n\n");
  return {
    content: join(components.filter((c) => c.id !== "negative")),
    negative: join(components.filter((c) => c.id === "negative")),
  };
};
