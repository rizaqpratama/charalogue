/** Provider-agnostic contract. Adapters live in src/server/generation. */
export type ProviderId = "google" | "openai";

export const ASPECT_RATIOS = {
  "3:4": "Portrait 3:4", "2:3": "Portrait 2:3", "9:16": "Tall 9:16", "1:1": "Square 1:1",
  "4:3": "Landscape 4:3", "3:2": "Landscape 3:2", "16:9": "Wide 16:9",
} as const;
export type AspectRatio = keyof typeof ASPECT_RATIOS;

export const QUALITIES = { standard: "Standard", high: "High (costs more)" } as const;
export type Quality = keyof typeof QUALITIES;

export const MAX_IMAGES_PER_REQUEST = 4;

/** The least any supported provider accepts, so switching provider never invalidates a form. */
export const MAX_REFERENCES = 14;

export type ReferenceImage = { data: Buffer; mimeType: string };

export type GenerationRequest = {
  prompt: string;
  negativePrompt: string;
  references: ReferenceImage[];
  aspectRatio: AspectRatio;
  quality: Quality;
  count: number;
};

export type GenerationResult = {
  images: Buffer[];
  /** Why some of the requested images are missing, if any are. */
  problem?: string;
};

export interface ImageGenerationProvider {
  readonly id: ProviderId;
  readonly label: string;
  readonly model: string;
  generate(request: GenerationRequest, signal: AbortSignal): Promise<GenerationResult>;
}

/** What the browser may know about a provider. Never includes the key. */
export type ProviderOption = { id: ProviderId; label: string; model: string };
