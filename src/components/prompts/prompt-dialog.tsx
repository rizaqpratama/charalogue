"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { SchemaForm, SelectField, TagsField, TextareaField, TextField, type Option } from "@/components/common/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { labelOptions, PROMPT_CATEGORIES } from "@/lib/domain";
import { TEMPLATE_VARIABLES } from "@/lib/prompts/composer";
import { extractVariables } from "@/lib/prompts/template";
import { promptSchema, type PromptForm } from "@/lib/schemas";
import { savePrompt } from "@/server/actions/library";

export type PromptDraft = PromptForm & { id: string | null };
export const emptyPrompt = (characterId = ""): PromptDraft =>
  ({ id: null, name: "", category: "base_identity", character_id: characterId, content: "", negative_content: "", tags: [] });

export function PromptDialog({ draft, onClose, characters, tagSuggestions }: {
  draft: PromptDraft | null; onClose: () => void; characters: Option[]; tagSuggestions: string[];
}) {
  return (
    <Dialog open={!!draft} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "Edit prompt" : "New prompt"}</DialogTitle>
          <DialogDescription>{draft?.id ? "Changing the text saves a new version. Earlier versions stay in the history." : "Save text you want to reuse, with or without variables."}</DialogDescription>
        </DialogHeader>
        {draft && (
          <SchemaForm schema={promptSchema} submitLabel="Save prompt" success="Prompt saved" onCancel={onClose} onSuccess={onClose} action={(form) => savePrompt(draft.id, form)}
            defaultValues={{ name: draft.name, category: draft.category, character_id: draft.character_id, content: draft.content, negative_content: draft.negative_content, tags: draft.tags }}>
            <TextField name="name" label="Name" autoFocus />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField name="category" label="Category" options={labelOptions(PROMPT_CATEGORIES)} />
              <SelectField name="character_id" label="Available to" emptyLabel="All characters" options={characters} />
            </div>
            <PromptText />
            <TagsField name="tags" label="Tags" suggestions={tagSuggestions} />
          </SchemaForm>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PromptText() {
  const { control, getValues, setValue } = useFormContext<PromptForm>();
  const [category, content] = useWatch({ control, name: ["category", "content"] });
  const unknown = extractVariables(content).filter((v) => !TEMPLATE_VARIABLES.includes(v));
  return (
    <>
      <div className="grid gap-2">
        <TextareaField name="content" label="Prompt" rows={7} inputClassName="font-mono text-xs leading-relaxed"
          hint={unknown.length ? `Not a known variable: ${unknown.join(", ")}` : undefined} />
        <div className="flex flex-wrap gap-1" aria-label="Insert a variable" role="group">
          {TEMPLATE_VARIABLES.map((v) => (
            <button key={v} type="button" className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.7rem] text-muted-foreground hover:text-foreground"
              onClick={() => setValue("content", `${getValues("content")}${/\S$/.test(getValues("content")) ? " " : ""}{{${v}}}`, { shouldDirty: true })}>{v}</button>
          ))}
        </div>
      </div>
      {category === "composed" && <TextareaField name="negative_content" label="Negative prompt" inputClassName="font-mono text-xs" />}
    </>
  );
}
