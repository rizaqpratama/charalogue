import "server-only";
import type { ImageGenerationProvider, ProviderOption } from "@/lib/generation";
import { googleProvider } from "./google";
import { openaiProvider } from "./openai";

/** Providers with a key on the server, read per request so keys never enter a bundle. */
export function getProviders(): ImageGenerationProvider[] {
  const env = process.env;
  return [
    env.GEMINI_API_KEY && googleProvider(
      env.GEMINI_API_KEY, env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1",
      env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1"),
    env.OPENAI_API_KEY && openaiProvider(
      env.OPENAI_API_KEY, env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-sunburst",
      env.OPENAI_BASE_URL || "https://api.openai.com/v1"),
  ].filter((p): p is ImageGenerationProvider => !!p);
}

export const listProviderOptions = (): ProviderOption[] => getProviders().map(({ id, label, model }) => ({ id, label, model }));

/** Images each user may request in 24 hours. Zero turns generation off. */
export function dailyLimit(): number {
  const raw = process.env.GENERATION_DAILY_LIMIT?.trim();
  if (!raw) return 20;
  const value = Number(raw);
  // A typo must not remove the spending limit.
  if (!Number.isInteger(value) || value < 0) throw new Error("GENERATION_DAILY_LIMIT must be a whole number.");
  return value;
}
