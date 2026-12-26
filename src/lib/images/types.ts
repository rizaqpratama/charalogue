import type { ApprovalStatus } from "@/lib/domain";
import type { Tables } from "@/lib/supabase/database.types";

type Generation = Pick<
  Tables<"image_generation_metadata">,
  "provider" | "model_name" | "prompt" | "negative_prompt" | "seed" | "generated_at"
>;

/** One row of the image_library view. View columns are generated as nullable, so this restates them. */
export type ImageRow = Tables<"image_assets"> & Generation & {
  character_name: string | null;
  outfit_name: string | null;
  identity_version_number: number | null;
  reference_asset_ids: string[];
  collection_ids: string[];
  tag_names: string[];
  search_text: string;
};

export type LibraryImage = Omit<ImageRow, "search_text" | "user_id" | "storage_path" | "thumbnail_path"> & {
  thumb_url: string;
  full_url: string;
};

export type ImageFilters = {
  q?: string;
  character?: string;
  collection?: string;
  status?: ApprovalStatus;
  tag?: string;
  favorite?: boolean;
  sort?: "newest" | "oldest" | "title";
  ids?: string[];
};

export type ImagePage = { items: LibraryImage[]; next: number | null; total: number };
