export * from "./types";

/** Neither provider has a negative prompt field, so exclusions are written into the instruction. */
export function buildInstruction(prompt: string, negativePrompt: string, referenceCount: number): string {
  return [
    referenceCount > 0 &&
      `The attached ${referenceCount === 1 ? "image is a reference" : "images are references"} for one character. ` +
      "Keep the same face, hair, skin tone, build and distinguishing features. Take the pose, outfit and setting from the description.",
    prompt.trim(),
    negativePrompt.trim() && `Avoid: ${negativePrompt.trim()}`,
  ].filter(Boolean).join("\n\n");
}

/**
 * Database fields for a generated image. The status is a constant, not a parameter: generated
 * images always enter the unreviewed gallery. A database trigger enforces the same rule.
 */
export const generatedAsset = (characterId: string, identityVersionId: string | null) => ({
  character_id: characterId,
  identity_version_id: identityVersionId,
  source: "generated" as const,
  approval_status: "unreviewed" as const,
});
