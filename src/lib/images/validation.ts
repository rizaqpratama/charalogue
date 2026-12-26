export const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // keep in step with the storage bucket limit
export const BUCKET = "character-assets";

export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;
export type ImageMime = keyof typeof IMAGE_TYPES;
export const IMAGE_MIMES = Object.keys(IMAGE_TYPES) as [ImageMime, ...ImageMime[]];
export const ACCEPT = IMAGE_MIMES.join(",");

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(file.type in IMAGE_TYPES)) return "Use a JPEG, PNG, WebP or AVIF image.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_IMAGE_BYTES) return "Images can be up to 25 MB.";
  return null;
}

/** Identifies an image from its leading bytes; the declared type is never trusted on its own. */
export function sniffImageType(bytes: Uint8Array): ImageMime | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG" && bytes[4] === 0x0d && bytes[5] === 0x0a) return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "image/avif";
  return null;
}

export const assetPaths = (userId: string, assetId: string, mime: ImageMime) => ({
  original: `${userId}/${assetId}/original.${IMAGE_TYPES[mime]}`,
  // No extension: browsers that cannot encode WebP fall back to PNG.
  thumbnail: `${userId}/${assetId}/thumb`,
});
