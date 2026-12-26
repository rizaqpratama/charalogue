"use client";

import { ColumnsIcon, FolderPlusIcon, HeartIcon, ImagesIcon, TagIcon, Trash2Icon, UploadIcon, XIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { ApprovalBadge } from "@/components/common/badges";
import { FilterSelect, SearchInput } from "@/components/common/controls";
import { TagInput } from "@/components/common/form";
import { EmptyState } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/use-action";
import { useImageActions, useImages, useLibraryOptions } from "@/hooks/use-images";
import { APPROVAL_STATUS, imageTitle, labelOptions, type ApprovalStatus } from "@/lib/domain";
import { layoutMasonry, type Box } from "@/lib/images/masonry";
import type { ImageFilters, LibraryImage } from "@/lib/images/types";
import { cn, plural } from "@/lib/utils";
import { tagImages } from "@/server/actions/images";
import { addToCollection, removeFromCollection } from "@/server/actions/library";
import { CompareDialog, MAX_COMPARE } from "./compare-dialog";
import { Lightbox } from "./lightbox";
import { StatusMenu } from "./status-menu";
import { UploadDialog } from "./upload-dialog";

const MAX_SELECTION = 100;

export function ImageGallery({ characterId, collectionId }: { characterId?: string; collectionId?: string }) {
  const [filters, setFilters] = useState<ImageFilters>({});
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const options = useLibraryOptions();
  const query = useImages({ ...filters, ...(characterId && { character: characterId }), ...(collectionId && { collection: collectionId }) });
  const { images } = query;
  const selection = images.filter((i) => selected.has(i.id));
  const filtered = Object.entries(filters).some(([key, value]) => key !== "sort" && value);

  const set = (change: Partial<ImageFilters>) => {
    setSelected(new Set());
    setFilters((f) => ({ ...f, ...change }));
  };
  const toggle = (id: string) => setSelected((current) => {
    const next = new Set(current);
    if (!next.delete(id) && next.size < MAX_SELECTION) next.add(id);
    return next;
  });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput key={resetKey} placeholder="Search images" onSearch={(q) => set({ q: q || undefined })} />
        {!characterId && (
          <FilterSelect label="Character" value={filters.character ?? ""} onChange={(v) => set({ character: v || undefined })}
            allLabel="All characters" options={options.characters.map((c) => ({ value: c.id, label: c.name }))} />
        )}
        <FilterSelect label="Status" value={filters.status ?? ""} onChange={(v) => set({ status: (v || undefined) as ApprovalStatus | undefined })}
          allLabel="Any status" options={labelOptions(APPROVAL_STATUS)} />
        {options.tags.length > 0 && (
          <FilterSelect label="Tag" value={filters.tag ?? ""} onChange={(v) => set({ tag: v || undefined })}
            allLabel="Any tag" options={options.tags.map((t) => ({ value: t, label: t }))} />
        )}
        <Button variant="outline" aria-pressed={!!filters.favorite} className={cn(filters.favorite && "border-foreground/40")}
          onClick={() => set({ favorite: filters.favorite ? undefined : true })}>
          <HeartIcon className={cn(filters.favorite && "fill-current")} /> Favorites
        </Button>
        <FilterSelect label="Sort" value={filters.sort ?? "newest"} onChange={(v) => set({ sort: v as ImageFilters["sort"] })}
          options={[{ value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" }, { value: "title", label: "Title" }]} />
        <span className="ml-auto text-sm text-muted-foreground" aria-live="polite">{query.isSuccess && plural(query.total, "image")}</span>
      </div>

      {query.isPending ? <GallerySkeleton /> : query.isError ? (
        <EmptyState icon={ImagesIcon} title="Images didn't load" description={query.error.message}>
          <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
        </EmptyState>
      ) : images.length === 0 ? (
        filtered ? (
          <EmptyState icon={ImagesIcon} title="No matching images" description="Nothing fits these filters.">
            <Button variant="outline" onClick={() => { setFilters({}); setResetKey((k) => k + 1); }}>Clear filters</Button>
          </EmptyState>
        ) : (
          <EmptyState icon={ImagesIcon} title="No images yet"
            description={collectionId ? "Upload here, or select images in the library and add them to this collection." : "Upload references or generated images to start reviewing them."}>
            <UploadDialog characterId={characterId} collectionId={collectionId}><Button><UploadIcon /> Upload images</Button></UploadDialog>
          </EmptyState>
        )
      ) : (
        <>
          <MasonryGrid images={images} selected={selected} onToggle={toggle} onOpen={setCurrentId} showCharacter={!characterId} />
          {query.hasNextPage && <LoadMore loading={query.isFetchingNextPage} onLoad={() => void query.fetchNextPage()} />}
        </>
      )}

      {selection.length > 0 && <BulkBar selection={selection} collectionId={collectionId} onClear={() => setSelected(new Set())} />}
      <Lightbox images={images} currentId={currentId} onChange={setCurrentId} />
    </div>
  );
}

function MasonryGrid({ images, selected, onToggle, onOpen, showCharacter }: {
  images: LibraryImage[]; selected: ReadonlySet<string>; onToggle: (id: string) => void; onOpen: (id: string) => void; showCharacter: boolean;
}) {
  const [width, setWidth] = useState(0);
  const measure = useCallback((node: HTMLUListElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const { boxes, height } = useMemo(() => layoutMasonry(images, width), [images, width]);
  return (
    <ul ref={measure} className="relative" style={{ height }}>
      {boxes.map((box, i) => (
        <Tile key={images[i].id} image={images[i]} box={box} selected={selected.has(images[i].id)} selecting={selected.size > 0}
          onToggle={onToggle} onOpen={onOpen} showCharacter={showCharacter} />
      ))}
    </ul>
  );
}

function Tile({ image, box, selected, selecting, onToggle, onOpen, showCharacter }: {
  image: LibraryImage; box: Box; selected: boolean; selecting: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void; showCharacter: boolean;
}) {
  const { toggleFavorite } = useImageActions();
  const title = imageTitle(image);
  const reveal = "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100";
  return (
    <li className={cn("group absolute overflow-hidden rounded-md", selected && "ring-2 ring-ring ring-offset-2 ring-offset-background")}
      style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.width, height: box.height }}>
      <button type="button" className="block size-full focus-visible:-outline-offset-4" onClick={() => (selecting ? onToggle(image.id) : onOpen(image.id))}
        aria-label={selecting ? `${selected ? "Deselect" : "Select"} ${title}` : `Open ${title}`}>
        <AssetImage src={image.thumb_url} alt="" className="size-full object-cover" />
      </button>
      <Checkbox checked={selected} onCheckedChange={() => onToggle(image.id)} aria-label={`Select ${title}`}
        className={cn("absolute top-2 left-2 size-5 border-white/70 bg-black/50", !selected && !selecting && reveal)} />
      <button type="button" onClick={() => toggleFavorite(image)} aria-pressed={image.is_favorite}
        aria-label={image.is_favorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
        className={cn("absolute top-1.5 right-1.5 rounded-md bg-black/50 p-1.5 text-white", !image.is_favorite && reveal)}>
        <HeartIcon className={cn("size-3.5", image.is_favorite && "fill-current")} />
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-1.5 p-2">
        <ApprovalBadge status={image.approval_status} />
        <span className={cn("min-w-0 truncate rounded bg-black/70 px-1.5 text-xs leading-5 text-white", reveal)}>
          {showCharacter && image.character_name ? image.character_name : title}
        </span>
      </div>
    </li>
  );
}

function LoadMore({ loading, onLoad }: { loading: boolean; onLoad: () => void }) {
  const observe = useCallback((node: HTMLButtonElement | null) => {
    if (!node) return;
    // Clicking the button is the same path as scrolling to it, so there is one code path to load.
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && node.click(), { rootMargin: "600px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <Button ref={observe} variant="ghost" className="mt-4 w-full" aria-disabled={loading} onClick={() => !loading && onLoad()}>
      {loading ? "Loading…" : "Show more"}
    </Button>
  );
}

function BulkBar({ selection, collectionId, onClear }: { selection: LibraryImage[]; collectionId?: string; onClear: () => void }) {
  const [comparing, setComparing] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagging, setTagging] = useState(false);
  const options = useLibraryOptions();
  const { remove } = useImageActions();
  const { run, pending } = useAction();
  const ids = selection.map((i) => i.id);
  const canCompare = selection.length >= 2 && selection.length <= MAX_COMPARE;
  return (
    <div role="toolbar" aria-label="Selected images"
      className="sticky bottom-4 z-20 mx-auto mt-4 flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-lg border bg-popover p-1.5 shadow-lg">
      <Button variant="ghost" size="icon" aria-label="Clear selection" onClick={onClear}><XIcon /></Button>
      <span className="pr-2 text-sm whitespace-nowrap" aria-live="polite">{selection.length} selected</span>
      <StatusMenu images={selection} onDone={onClear} />
      <Popover open={tagging} onOpenChange={setTagging}>
        <PopoverTrigger asChild><Button variant="outline"><TagIcon /> Tag</Button></PopoverTrigger>
        <PopoverContent className="grid w-72 gap-3">
          <TagInput value={tags} onChange={setTags} suggestions={options.tags} aria-label="Tags to add" />
          <Button disabled={!tags.length || pending} onClick={() => run(() => tagImages(ids, tags), {
            success: `Tagged ${plural(ids.length, "image")}`, onSuccess: () => { setTags([]); setTagging(false); onClear(); },
          })}>Add tags</Button>
        </PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline" disabled={pending || !options.collections.length}><FolderPlusIcon /> Collect</Button></DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-72">
          {options.collections.map((c) => (
            <DropdownMenuItem key={c.id} onSelect={() => run(() => addToCollection(c.id, ids), { success: `Added to ${c.name}`, onSuccess: onClear })}>{c.name}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="outline" disabled={!canCompare} onClick={() => setComparing(true)} title={canCompare ? undefined : `Select 2 to ${MAX_COMPARE} images to compare`}>
        <ColumnsIcon /> Compare
      </Button>
      {collectionId && (
        <Button variant="outline" disabled={pending} onClick={() => run(() => removeFromCollection(collectionId, ids), { success: "Removed from collection", onSuccess: onClear })}>
          Remove from collection
        </Button>
      )}
      <Button variant="destructive" size="icon" aria-label="Delete selected images" onClick={() => void remove(selection, onClear)}><Trash2Icon /></Button>
      <CompareDialog images={selection} open={comparing} onOpenChange={setComparing} />
    </div>
  );
}

export function GallerySkeleton() {
  const heights = [240, 320, 200, 280, 340, 220, 300, 260];
  return (
    <div className="columns-2 gap-2 md:columns-3 xl:columns-4" aria-label="Loading images" role="status">
      {heights.map((height, i) => <Skeleton key={i} className="mb-2 w-full rounded-md" style={{ height }} />)}
    </div>
  );
}
