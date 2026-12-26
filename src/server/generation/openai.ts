import "server-only";
import { buildInstruction, type AspectRatio, type ImageGenerationProvider } from "@/lib/generation";
import { blocked, httpError, ProviderError } from "./provider-error";

const LABEL = "OpenAI";
// Both edges must be multiples of 16, with at least 655,360 pixels in total.
const SIZES: Record<AspectRatio, string> = {
  "1:1": "1024x1024", "3:4": "1152x1536", "4:3": "1536x1152", "2:3": "1024x1536", "3:2": "1536x1024",
  "9:16": "864x1536", "16:9": "1536x864",
};
type Response = { data?: { b64_json?: string }[]; error?: { code?: string | null; message?: string } };

export function openaiProvider(apiKey: string, model: string, baseUrl: string): ImageGenerationProvider {
  return {
    id: "openai", label: LABEL, model,
    async generate({ prompt, negativePrompt, references, aspectRatio, quality, count }, signal) {
      const response = await fetch(`${baseUrl}/images/${references.length ? "edits" : "generations"}`, {
        method: "POST",
        signal,
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt: buildInstruction(prompt, negativePrompt, references.length),
          n: count,
          size: SIZES[aspectRatio],
          quality: quality === "high" ? "high" : "medium",
          output_format: "png",
          ...(references.length && {
            images: references.map((r) => ({ image_url: `data:${r.mimeType};base64,${r.data.toString("base64")}` })),
          }),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as Response;
      if (!response.ok) {
        if (body.error?.code === "moderation_blocked") throw blocked(LABEL);
        throw httpError(LABEL, response.status, body.error?.code ?? "", body.error?.message ?? "");
      }
      const images = (body.data ?? []).flatMap((d) => (d.b64_json ? [Buffer.from(d.b64_json, "base64")] : []));
      if (!images.length) throw new ProviderError(`${LABEL} returned no image. Try again.`);
      return { images, problem: images.length < count ? `${LABEL} returned ${images.length} of ${count} images.` : undefined };
    },
  };
}
