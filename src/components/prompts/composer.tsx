"use client";

import { move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, ImageIcon, LibraryIcon, RotateCcwIcon, SaveIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FilterSelect } from "@/components/common/controls";
import { CopyButton } from "@/components/common/copy-button";
import { AssetPicker } from "@/components/images/asset-picker";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { setStudioDraft } from "@/lib/generation/draft";
import { buildContext, COMPONENTS, composePrompt, composeTemplate, defaultComponents, type ComposerCharacter, type PromptComponent } from "@/lib/prompts/composer";
import { cn, plural } from "@/lib/utils";
import { attachPrompt } from "@/server/actions/images";
import type { OutfitPrompt, Prompt } from "@/server/repositories/library";
import { PromptDialog, type PromptDraft } from "./prompt-dialog";

type CharacterChoice = ComposerCharacter & { id: string };

export function PromptComposer({ characters, prompts, outfits, tags, initialCharacterId }: {
  characters: CharacterChoice[]; prompts: Prompt[]; outfits: OutfitPrompt[]; tags: string[]; initialCharacterId: string;
}) {
  const [characterId, setCharacterId] = useState(initialCharacterId);
  const [outfitId, setOutfitId] = useState("");
  const [scene, setScene] = useState("");
  const [components, setComponents] = useState<PromptComponent[]>(defaultComponents);
  const [draft, setDraft] = useState<PromptDraft | null>(null);
  const [attaching, setAttaching] = useState(false);
  const { run, pending } = useAction();
  const router = useRouter();

  const character = characters.find((c) => c.id === characterId) ?? null;
  const available = outfits.filter((o) => o.character_id === characterId);
  const outfit = available.find((o) => o.id === outfitId);
  const context = buildContext({ character, outfitDescription: outfit?.prompt ?? "", sceneDescription: scene });
  const result = composePrompt(components, context);
  const usable = prompts.filter((p) => !p.character_id || p.character_id === characterId);

  const update = (id: string, change: Partial<PromptComponent>) => setComponents((all) => all.map((c) => (c.id === id ? { ...c, ...change } : c)));
  const shift = (index: number, by: number) => setComponents((all) => {
    const next = [...all];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    return next;
  });
  const saveAsTemplate = () => {
    const template = composeTemplate(components);
    setDraft({ id: null, name: "", category: "composed", character_id: characterId, content: template.content, negative_content: template.negative, tags: [] });
  };
  const openStudio = () => {
    setStudioDraft({ characterId, prompt: result.positive, negativePrompt: result.negative });
    router.push(`/studio?character=${characterId}&draft=1`);
  };
  const fullText = result.negative ? `${result.positive}\n\nNegative prompt: ${result.negative}` : result.positive;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
      <div className="min-w-0">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1.5"><span className="text-sm font-medium">Character</span>
            <FilterSelect label="Character" value={characterId} allLabel="No character" className="w-full max-w-none" onChange={(v) => { setCharacterId(v); setOutfitId(""); }} options={characters.map((c) => ({ value: c.id, label: c.name }))} /></div>
          <div className="grid gap-1.5"><span className="text-sm font-medium">Outfit preset</span>
            {available.length ? <FilterSelect label="Outfit preset" value={outfitId} allLabel="None" className="w-full max-w-none" onChange={setOutfitId} options={available.map((o) => ({ value: o.id, label: o.name }))} />
              : <p className="flex h-8 items-center text-sm text-muted-foreground">{characterId ? "No presets for this character" : "Choose a character first"}</p>}</div>
          <div className="grid gap-1.5"><Label htmlFor="scene">Scene</Label><Input id="scene" value={scene} maxLength={2000} placeholder="Rooftop garden at dusk" onChange={(e) => setScene(e.target.value)} /></div>
        </div>
        <DragDropProvider onDragEnd={(event) => { if (!event.canceled) setComponents((all) => move(all, event)); }}>
          <ol className="grid gap-2" aria-label="Prompt components">
            {components.map((component, index) => (
              <ComponentCard key={component.id} component={component} index={index} last={index === components.length - 1}
                prompts={usable.filter((p) => p.category === COMPONENTS[component.id].category || COMPONENTS[component.id].alsoFrom?.includes(p.category))}
                onChange={(change) => update(component.id, change)} onShift={(by) => shift(index, by)} />
            ))}
          </ol>
        </DragDropProvider>
        <Button variant="ghost" className="mt-3" onClick={() => setComponents(defaultComponents())}><RotateCcwIcon /> Reset components</Button>
      </div>

      <section aria-label="Final prompt" className="lg:sticky lg:top-6 lg:self-start">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Final prompt</h2>
          <span className="font-mono text-xs text-muted-foreground">{plural(result.positive.length, "character")}</span>
        </div>
        <div className="rounded-lg border bg-card">
          <output className="block max-h-[45dvh] overflow-y-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap" data-testid="resolved-prompt">
            {result.positive ? <Highlighted text={result.positive} /> : <span className="text-muted-foreground">Fill in a component to see the prompt.</span>}
          </output>
          {result.negative && (
            <div className="border-t p-4">
              <p className="mb-1 text-xs text-muted-foreground">Negative prompt</p>
              <output className="block font-mono text-xs leading-relaxed whitespace-pre-wrap" data-testid="resolved-negative"><Highlighted text={result.negative} /></output>
            </div>
          )}
        </div>
        {result.missing.length > 0 && <p role="status" className="mt-2 text-sm text-muted-foreground">Still empty: {result.missing.join(", ")}. Fill these in, or turn off the components that use them.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={!result.positive || !characterId || result.missing.length > 0} onClick={openStudio}><SparklesIcon /> Generate</Button>
          <CopyButton variant="outline" text={fullText} label="Copy prompt" disabled={!result.positive} />
          <Button variant="outline" disabled={!result.positive} onClick={saveAsTemplate}><SaveIcon /> Save as template</Button>
          <Button variant="outline" disabled={!result.positive || pending} onClick={() => setAttaching(true)}><ImageIcon /> Attach to image</Button>
        </div>
      </section>

      <PromptDialog draft={draft} onClose={() => setDraft(null)} tagSuggestions={tags} characters={characters.map((c) => ({ value: c.id, label: c.name }))} />
      <AssetPicker open={attaching} onOpenChange={setAttaching} characterId={characterId || undefined} title="Attach prompt to an image"
        description="Replaces the generation prompt and negative prompt saved on that image."
        onPick={([image]) => run(() => attachPrompt(image.id, result.positive, result.negative), { success: "Prompt attached to image" })} />
    </div>
  );
}

/** Marks variables that have no value yet. */
function Highlighted({ text }: { text: string }) {
  return text.split(/(\{\{[^{}]+\}\})/).map((part, i) => (i % 2 ? <mark key={i} className="rounded bg-destructive/20 text-destructive">{part}</mark> : part));
}

function ComponentCard({ component, index, last, prompts, onChange, onShift }: {
  component: PromptComponent; index: number; last: boolean; prompts: Prompt[]; onChange: (change: Partial<PromptComponent>) => void; onShift: (by: number) => void;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id: component.id, index });
  const { label, placeholder } = COMPONENTS[component.id];
  const fieldId = `component-${component.id}`;
  return (
    <li ref={ref} className={cn("rounded-lg border bg-card p-3", isDragging && "shadow-lg", !component.enabled && "bg-transparent")}>
      <div className="flex items-center gap-1">
        <button ref={handleRef} type="button" aria-label={`Drag ${label}`} className="cursor-grab touch-none rounded p-1 text-muted-foreground hover:text-foreground"><GripVerticalIcon className="size-4" /></button>
        <Label htmlFor={fieldId} className={cn("flex-1", !component.enabled && "text-muted-foreground")}>{label}</Label>
        {prompts.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" aria-label={`Insert a saved prompt into ${label}`}><LibraryIcon /> Saved</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-72 max-w-72">
              {prompts.map((p) => <DropdownMenuItem key={p.id} onSelect={() => onChange({ content: p.content, enabled: true })}><span className="truncate">{p.name}</span></DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button variant="ghost" size="icon-sm" disabled={index === 0} aria-label={`Move ${label} up`} onClick={() => onShift(-1)}><ArrowUpIcon /></Button>
        <Button variant="ghost" size="icon-sm" disabled={last} aria-label={`Move ${label} down`} onClick={() => onShift(1)}><ArrowDownIcon /></Button>
        <Switch checked={component.enabled} onCheckedChange={(enabled) => onChange({ enabled })} aria-label={`Include ${label}`} className="ml-1" />
      </div>
      {component.enabled && (
        <Textarea id={fieldId} value={component.content} rows={2} placeholder={placeholder} onChange={(e) => onChange({ content: e.target.value })} className="mt-2 min-h-14 font-mono text-xs leading-relaxed" />
      )}
    </li>
  );
}
