"use client";

import { BookOpenTextIcon, EllipsisVerticalIcon, HeartIcon, HistoryIcon, PencilIcon, PlusIcon, Trash2Icon, WandSparklesIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useConfirm } from "@/components/common/confirm";
import { FavoriteButton, FilterSelect, SearchInput } from "@/components/common/controls";
import { CopyButton } from "@/components/common/copy-button";
import type { Option } from "@/components/common/form";
import { EmptyState } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/use-action";
import { useFilters } from "@/hooks/use-filters";
import { labelOptions, PROMPT_CATEGORIES } from "@/lib/domain";
import type { Tables } from "@/lib/supabase/database.types";
import { cn, formatDate } from "@/lib/utils";
import { deletePrompt, getPromptVersions, restorePromptVersion, setPromptFavorite } from "@/server/actions/library";
import type { Prompt } from "@/server/repositories/library";
import { emptyPrompt, PromptDialog, type PromptDraft } from "./prompt-dialog";

export function PromptList({ prompts, characters, tags, characterId }: {
  prompts: Prompt[]; characters: Option[]; tags: string[];
  /** Set on a character's own Prompts tab, where scope is fixed. */
  characterId?: string;
}) {
  const { get, set, clear, pending } = useFilters();
  const [draft, setDraft] = useState<PromptDraft | null>(null);
  const [history, setHistory] = useState<Prompt | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const filtered = ["q", "category", "scope", "tag", "favorite"].some((k) => get(k));
  const create = () => setDraft(emptyPrompt(characterId));
  return (
    <>
      <div className={cn("mb-5 flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60")} aria-busy={pending}>
        <SearchInput key={resetKey} initial={get("q")} placeholder="Search prompts" onSearch={(q) => set({ q })} />
        <FilterSelect label="Category" value={get("category")} onChange={(v) => set({ category: v })} allLabel="All categories" options={labelOptions(PROMPT_CATEGORIES)} />
        {!characterId && <FilterSelect label="Available to" value={get("scope")} onChange={(v) => set({ scope: v })} allLabel="Any character" options={[{ value: "global", label: "Global only" }, ...characters]} />}
        {tags.length > 0 && <FilterSelect label="Tag" value={get("tag")} onChange={(v) => set({ tag: v })} allLabel="Any tag" options={tags.map((t) => ({ value: t, label: t }))} />}
        <Button variant="outline" size="icon" aria-label="Favorites only" aria-pressed={!!get("favorite")} onClick={() => set({ favorite: get("favorite") ? null : "1" })}
          className={cn(get("favorite") && "border-foreground/40")}><HeartIcon className={cn(get("favorite") && "fill-current")} /></Button>
        {filtered && <Button variant="ghost" onClick={() => { clear(); setResetKey((k) => k + 1); }}>Clear</Button>}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" asChild><Link href={characterId ? `/prompts/composer?character=${characterId}` : "/prompts/composer"}><WandSparklesIcon /> Open composer</Link></Button>
          <Button onClick={create}><PlusIcon /> New prompt</Button>
        </div>
      </div>
      {prompts.length === 0 ? (
        filtered ? <EmptyState icon={BookOpenTextIcon} title="No matching prompts" description="Try fewer filters or a different search." />
          : <EmptyState icon={BookOpenTextIcon} title="No prompts yet" description="Save the wording that works so you can reuse it across images."><Button onClick={create}><PlusIcon /> New prompt</Button></EmptyState>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {prompts.map((p) => <PromptCard key={p.id} prompt={p} showCharacter={!characterId} onHistory={() => setHistory(p)}
            onEdit={() => setDraft({ id: p.id, name: p.name, category: p.category, character_id: p.character_id ?? "", content: p.content, negative_content: p.negative_content, tags: p.tags })} />)}
        </ul>
      )}
      <PromptDialog draft={draft} onClose={() => setDraft(null)} characters={characters} tagSuggestions={tags} />
      <Dialog open={!!history} onOpenChange={(open) => !open && setHistory(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>Version history</DialogTitle><DialogDescription>{history?.name}</DialogDescription></DialogHeader>
          {history && <PromptHistory prompt={history} onDone={() => setHistory(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function PromptCard({ prompt: p, showCharacter, onEdit, onHistory }: { prompt: Prompt; showCharacter: boolean; onEdit: () => void; onHistory: () => void }) {
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const remove = async () => {
    if (await confirm({ title: `Delete ${p.name}?`, description: "The prompt and its version history are deleted permanently.", action: "Delete prompt" }))
      run(() => deletePrompt(p.id), { success: "Prompt deleted" });
  };
  const text = p.negative_content ? `${p.content}\n\nNegative prompt: ${p.negative_content}` : p.content;
  return (
    <li className="flex min-w-0 flex-col rounded-lg border bg-card p-4">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{p.name}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {PROMPT_CATEGORIES[p.category]}{showCharacter && ` · ${p.character_name ?? "All characters"}`} · v{p.current_version}
          </p>
        </div>
        <CopyButton text={text} label={`Copy ${p.name}`} iconOnly variant="ghost" size="icon-sm" />
        <FavoriteButton name={p.name} value={p.is_favorite} action={(v) => setPromptFavorite(p.id, v)} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Actions for ${p.name}`}><EllipsisVerticalIcon /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onSelect={onEdit}><PencilIcon /> Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={onHistory}><HistoryIcon /> Version history</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => void remove()}><Trash2Icon /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="mt-3 line-clamp-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">{p.content}</p>
      {p.tags.length > 0 && <ul aria-label="Tags" className="mt-auto flex flex-wrap gap-1 pt-3">{p.tags.map((t) => <li key={t} className="rounded bg-secondary px-1.5 py-0.5 text-xs">{t}</li>)}</ul>}
    </li>
  );
}

function PromptHistory({ prompt, onDone }: { prompt: Prompt; onDone: () => void }) {
  const [state, setState] = useState<{ versions?: Tables<"prompt_versions">[]; error?: string }>({});
  const { run, pending } = useAction();
  useEffect(() => {
    let active = true;
    getPromptVersions(prompt.id).then(
      (result) => active && setState(result.ok ? { versions: result.data } : { error: result.error }),
      () => active && setState({ error: "We couldn't load the history. Close this and try again." }),
    );
    return () => { active = false; };
  }, [prompt.id]);
  if (state.error) return <p role="alert" className="text-sm text-destructive">{state.error}</p>;
  if (!state.versions) return <div role="status" aria-label="Loading history" className="grid gap-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>;
  return (
    <ol className="grid gap-4">
      {state.versions.map((v, i) => (
        <li key={v.id}>
          <div className="mb-1 flex min-h-7 items-center gap-2 text-sm">
            <span className="font-mono">v{v.version_number}</span><span className="text-muted-foreground">{formatDate(v.created_at)}</span>
            {i === 0 ? <span className="ml-auto text-xs text-muted-foreground">Current</span> : (
              <Button size="sm" variant="outline" className="ml-auto" disabled={pending} onClick={() => run(() => restorePromptVersion(v.id), { success: `Restored version ${v.version_number}`, onSuccess: onDone })}>Restore</Button>
            )}
          </div>
          <p className="bg-stage max-h-48 overflow-y-auto rounded-md p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{v.content}{v.negative_content && `\n\nNegative prompt: ${v.negative_content}`}</p>
        </li>
      ))}
    </ol>
  );
}
