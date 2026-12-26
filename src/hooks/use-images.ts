"use client";

import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useMemo } from "react";
import type { ApprovalStatus } from "@/lib/domain";
import type { ImageFilters, ImagePage, LibraryImage } from "@/lib/images/types";
import { plural } from "@/lib/utils";
import { deleteImages, setImageFavorite, setImageStatus } from "@/server/actions/images";
import { useConfirm } from "@/components/common/confirm";
import { useAction } from "./use-action";

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? "Something went wrong.");
  return body as T;
}

function toQuery(filters: ImageFilters, offset: number) {
  const params = new URLSearchParams({ offset: String(offset) });
  for (const [key, value] of Object.entries(filters)) {
    if (value === true) params.set(key, "1");
    else if (Array.isArray(value)) params.set(key, value.join(","));
    else if (value) params.set(key, String(value));
  }
  return params;
}

export function useImages(filters: ImageFilters, enabled = true) {
  const query = useInfiniteQuery({
    queryKey: ["images", filters],
    queryFn: ({ pageParam, signal }) => getJson<ImagePage>(`/api/images?${toQuery(filters, pageParam)}`, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => last.next,
    enabled,
  });
  const images = useMemo(() => {
    // Offsets can shift while uploading, so guard against a row appearing on two pages.
    const seen = new Map<string, LibraryImage>();
    query.data?.pages.forEach((page) => page.items.forEach((image) => seen.set(image.id, image)));
    return [...seen.values()];
  }, [query.data]);
  return { ...query, images, total: query.data?.pages[0]?.total ?? 0 };
}

export type LibraryOptions = {
  characters: { id: string; name: string }[];
  collections: { id: string; name: string }[];
  tags: string[];
  outfits: { id: string; name: string; character_id: string }[];
  versions: { id: string; version_number: number; character_id: string }[];
};
const NO_OPTIONS: LibraryOptions = { characters: [], collections: [], tags: [], outfits: [], versions: [] };

export function useLibraryOptions(): LibraryOptions {
  // Lives under "images" so it refreshes with every mutation.
  const { data } = useQuery({
    queryKey: ["images", "options"],
    queryFn: ({ signal }) => getJson<LibraryOptions>("/api/library-options", signal),
  });
  return data ?? NO_OPTIONS;
}

/** Image mutations that update every open gallery immediately and settle against the server. */
export function useImageActions() {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { run, pending } = useAction();

  const patch = async (ids: string[], change: (image: LibraryImage) => LibraryImage | null) => {
    await queryClient.cancelQueries({ queryKey: ["images"] });
    queryClient.setQueriesData<InfiniteData<ImagePage>>({ queryKey: ["images"] }, (data) =>
      data?.pages && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.flatMap((image) => (ids.includes(image.id) ? (change(image) ?? []) : image)),
        })),
      });
  };
  const optimistic = async <T,>(ids: string[], change: (image: LibraryImage) => LibraryImage | null, action: () => Promise<T>) => {
    await patch(ids, change);
    try {
      return await action();
    } finally {
      void queryClient.invalidateQueries({ queryKey: ["images"] });
    }
  };

  return {
    pending,
    toggleFavorite: (image: LibraryImage) =>
      run(() => optimistic([image.id], (i) => ({ ...i, is_favorite: !image.is_favorite }), () => setImageFavorite(image.id, !image.is_favorite))),
    setStatus: async (images: LibraryImage[], status: ApprovalStatus, onDone?: () => void) => {
      if (status === "canonical") {
        const ok = await confirm({
          title: images.length === 1 ? "Promote to canonical?" : `Promote ${images.length} images to canonical?`,
          description: "Canonical references define what this character looks like. They become available when you lock an identity version.",
          action: "Promote", destructive: false,
        });
        if (!ok) return;
      }
      const ids = images.map((i) => i.id);
      run(() => optimistic(ids, (i) => ({ ...i, approval_status: status }), () => setImageStatus(ids, status)), {
        success: `${plural(ids.length, "image")} marked ${status}`, onSuccess: onDone,
      });
    },
    remove: async (images: LibraryImage[], onDone?: () => void) => {
      const ok = await confirm({
        title: images.length === 1 ? "Delete this image?" : `Delete ${images.length} images?`,
        description: "The original files are removed permanently, along with their details.",
        action: "Delete",
      });
      if (!ok) return;
      run(() => deleteImages(images.map((i) => i.id)), {
        success: `${plural(images.length, "image")} deleted`, onSuccess: onDone,
      });
    },
  };
}
