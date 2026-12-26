import "server-only";
import { buildInstruction, type GenerationRequest, type ImageGenerationProvider } from "@/lib/generation";
import { blocked, httpError, ProviderError } from "./provider-error";

const LABEL = "Google Gemini";
type Part = { thought?: boolean; inlineData?: { data?: string } };
type Response = {
  candidates?: { finishReason?: string; content?: { parts?: Part[] } }[];
  promptFeedback?: { blockReason?: string };
  error?: { status?: string; message?: string };
};
const BLOCKED = /SAFETY|PROHIBITED|BLOCKLIST|RECITATION|SPII/;

export function googleProvider(apiKey: string, model: string, baseUrl: string): ImageGenerationProvider {
  async function one({ prompt, negativePrompt, references, aspectRatio, quality }: GenerationRequest, signal: AbortSignal) {
    const response = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      signal,
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: buildInstruction(prompt, negativePrompt, references.length) },
            ...references.map((r) => ({ inline_data: { mime_type: r.mimeType, data: r.data.toString("base64") } })),
          ],
        }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio, imageSize: quality === "high" ? "2K" : "1K" },
        },
      }),
    });
    const body = (await response.json().catch(() => ({}))) as Response;
    if (!response.ok) throw httpError(LABEL, response.status, body.error?.status ?? "", body.error?.message ?? "");
    const candidate = body.candidates?.[0];
    // Reasoning models can include draft images, which are marked as thoughts.
    const image = candidate?.content?.parts?.findLast((p) => p.inlineData?.data && !p.thought)?.inlineData?.data;
    if (image) return Buffer.from(image, "base64");
    if (body.promptFeedback?.blockReason || BLOCKED.test(candidate?.finishReason ?? "")) throw blocked(LABEL);
    throw new ProviderError(`${LABEL} returned no image. Try describing the picture more directly.`);
  }

  return {
    id: "google", label: LABEL, model,
    // One image per call, so several are requested side by side and partial success is kept.
    async generate(request, signal) {
      const results = await Promise.allSettled(Array.from({ length: request.count }, () => one(request, signal)));
      const images = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      const failure = results.find((r) => r.status === "rejected")?.reason;
      if (!images.length) throw failure;
      if (!failure) return { images };
      const reason = failure instanceof ProviderError ? ` ${failure.message}` : "";
      return { images, problem: `${LABEL} returned ${images.length} of ${request.count} images.${reason}` };
    },
  };
}
