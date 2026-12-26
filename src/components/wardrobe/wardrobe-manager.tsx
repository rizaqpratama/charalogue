"use client";

import { PencilIcon, PlusIcon, ShirtIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { AssetImage } from "@/components/common/asset-image";
import { useConfirm } from "@/components/common/confirm";
import { FilterSelect } from "@/components/common/controls";
import { ChipsField, Field, SchemaForm, SelectField, str, TextareaField, TextField, type Option } from "@/components/common/form";
import { EmptyState, Section } from "@/components/common/layout";
import { ImageListInput } from "@/components/images/asset-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAction } from "@/hooks/use-action";
import { useFilters } from "@/hooks/use-filters";
import { OUTFIT_OCCASIONS } from "@/lib/domain";
import { outfitSchema, wardrobeItemSchema, type OutfitForm, type WardrobeItemForm } from "@/lib/schemas";
import { deleteOutfit, deleteWardrobeItem, saveOutfit, saveWardrobeItem } from "@/server/actions/library";
import type { Outfit, WardrobeItem } from "@/server/repositories/library";

export function WardrobeManager({ items, outfits, characters, characterId }: { items: WardrobeItem[]; outfits: Outfit[]; characters: Option[]; characterId: string }) {
  const { set } = useFilters();
  const [item, setItem] = useState<WardrobeItem | "new" | null>(null);
  const [outfit, setOutfit] = useState<Outfit | "new" | null>(null);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const editItem = item === "new" ? null : item;
  const editOutfit = outfit === "new" ? null : outfit;
  if (!characters.length) return <EmptyState icon={ShirtIcon} title="Create a character first" description="Each wardrobe belongs to a character." />;
  const removeItem = async (i: WardrobeItem) => {
    if (await confirm({ title: `Delete ${i.name}?`, description: "It is also removed from any outfit that uses it. Its images stay in the library.", action: "Delete item" })) run(() => deleteWardrobeItem(i.id), { success: "Item deleted" });
  };
  const removeOutfit = async (o: Outfit) => {
    if (await confirm({ title: `Delete ${o.name}?`, description: "The items stay in the wardrobe. Images using this preset lose the link.", action: "Delete outfit" })) run(() => deleteOutfit(o.id), { success: "Outfit deleted" });
  };
  const preset = characterId || (characters.length === 1 ? characters[0].value : "");
  return (
    <div className="grid gap-10">
      <FilterSelect label="Character" value={characterId} onChange={(v) => set({ character: v })} allLabel="All characters" options={characters} />
      <Section title="Outfit presets" description="Combinations you can pick in the composer and link to images."
        action={<Button variant="outline" disabled={!items.length} onClick={() => setOutfit("new")}><PlusIcon /> New outfit</Button>}>
        {outfits.length === 0 ? <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">{items.length ? "Combine items into an outfit you can reuse." : "Add wardrobe items, then combine them into outfits."}</p> : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {outfits.map((o) => {
              const parts = o.item_ids.flatMap((id) => items.find((i) => i.id === id) ?? []);
              return (
                <li key={o.id} className="rounded-lg border bg-card p-4">
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1"><h3 className="truncate font-medium">{o.name}</h3><p className="truncate text-xs text-muted-foreground">{o.occasion}{!characterId && ` · ${o.character_name}`}</p></div>
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${o.name}`} onClick={() => setOutfit(o)}><PencilIcon /></Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${o.name}`} disabled={pending} onClick={() => void removeOutfit(o)}><Trash2Icon /></Button>
                  </div>
                  {o.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{o.description}</p>}
                  <p className="mt-2 text-sm">{parts.map((p) => p.name).join(", ") || "No items left"}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
      <Section title="Items" action={<Button onClick={() => setItem("new")}><PlusIcon /> New item</Button>}>
        {items.length === 0 ? <EmptyState icon={ShirtIcon} title="The wardrobe is empty" description="Record garments once, then reuse the same wording in every prompt." /> : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-5">
            {items.map((i) => (
              <li key={i.id} className="min-w-0">
                <AssetImage src={i.images[0]?.thumb_url} alt={i.name} className="aspect-square w-full rounded-lg object-contain" />
                <div className="mt-2 flex items-start">
                  <div className="min-w-0 flex-1"><h3 className="truncate font-medium">{i.name}</h3>
                    <p className="truncate text-sm text-muted-foreground">{[i.category, i.color, i.material].filter(Boolean).join(", ")}</p>
                    {!characterId && <p className="truncate text-xs text-muted-foreground">{i.character_name}</p>}</div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${i.name}`} onClick={() => setItem(i)}><PencilIcon /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${i.name}`} disabled={pending} onClick={() => void removeItem(i)}><Trash2Icon /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Dialog open={!!item} onOpenChange={(open) => !open && setItem(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editItem ? "Edit item" : "New wardrobe item"}</DialogTitle><DialogDescription>Describe it the way a prompt should.</DialogDescription></DialogHeader>
          {item && (
            <SchemaForm schema={wardrobeItemSchema} submitLabel="Save item" success="Item saved" onCancel={() => setItem(null)} onSuccess={() => setItem(null)} action={(form) => saveWardrobeItem(editItem?.id ?? null, form)}
              defaultValues={{
                character_id: editItem?.character_id ?? preset, name: str(editItem?.name), category: str(editItem?.category), description: str(editItem?.description), color: str(editItem?.color),
                material: str(editItem?.material), style: str(editItem?.style), accessories: str(editItem?.accessories), outfit_prompt: str(editItem?.outfit_prompt), image_ids: editItem?.images.map((x) => x.id) ?? [],
              } satisfies WardrobeItemForm}>
              <ItemFields characters={characters} fixed={!!editItem} />
            </SchemaForm>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!outfit} onOpenChange={(open) => !open && setOutfit(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{editOutfit ? "Edit outfit" : "New outfit"}</DialogTitle><DialogDescription>Items are combined in the order you select them.</DialogDescription></DialogHeader>
          {outfit && (
            <SchemaForm schema={outfitSchema} submitLabel="Save outfit" success="Outfit saved" onCancel={() => setOutfit(null)} onSuccess={() => setOutfit(null)} action={(form) => saveOutfit(editOutfit?.id ?? null, form)}
              defaultValues={{ character_id: editOutfit?.character_id ?? preset, name: str(editOutfit?.name), occasion: (editOutfit?.occasion as OutfitForm["occasion"]) ?? "Casual", description: str(editOutfit?.description), item_ids: editOutfit?.item_ids ?? [] }}>
              <OutfitFields characters={characters} items={items} fixed={!!editOutfit} />
            </SchemaForm>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ItemFields({ characters, fixed }: { characters: Option[]; fixed: boolean }) {
  const { control } = useFormContext<WardrobeItemForm>();
  const characterId = useWatch({ control, name: "character_id" });
  return (
    <>
      {!fixed && <SelectField name="character_id" label="Character" options={characters} placeholder="Choose a character" />}
      <TextField name="name" label="Name" placeholder="Waxed field jacket" />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="category" label="Category" placeholder="Outerwear" /><TextField name="style" label="Style" placeholder="Utilitarian" />
        <TextField name="color" label="Color" placeholder="Olive" /><TextField name="material" label="Material" placeholder="Waxed cotton" />
      </div>
      <TextareaField name="description" label="Description" rows={2} />
      <TextField name="accessories" label="Associated accessories" placeholder="Brass compass, leather gloves" />
      <TextareaField name="outfit_prompt" label="Outfit prompt" inputClassName="font-mono text-xs" hint="Used in the composer. Without it, color, material and name are used." />
      <Field name="image_ids" label="Reference images">
        {() => <Controller control={control} name="image_ids" render={({ field }) => <ImageListInput value={field.value} onChange={field.onChange} title="Reference images" characterId={characterId || undefined} />} />}
      </Field>
    </>
  );
}

function OutfitFields({ characters, items, fixed }: { characters: Option[]; items: WardrobeItem[]; fixed: boolean }) {
  const { control, setValue } = useFormContext<OutfitForm>();
  const characterId = useWatch({ control, name: "character_id" });
  return (
    <>
      {!fixed && <SelectField name="character_id" label="Character" options={characters} placeholder="Choose a character" onValueChange={() => setValue("item_ids", [])} />}
      <TextField name="name" label="Name" placeholder="Harbor patrol" />
      <SelectField name="occasion" label="Type" options={OUTFIT_OCCASIONS.map((o) => ({ value: o, label: o }))} />
      <ChipsField name="item_ids" label="Items" options={items.filter((i) => i.character_id === characterId).map((i) => ({ value: i.id, label: i.name }))} empty={characterId ? "This character has no wardrobe items yet." : "Choose a character to see their items."} />
      <TextareaField name="description" label="Description" hint="Placed before the item prompts in the composer." />
    </>
  );
}
