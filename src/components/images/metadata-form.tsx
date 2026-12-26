"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Field, SchemaForm, SelectField, str, TagsField, TextareaField, TextField } from "@/components/common/form";
import { useLibraryOptions } from "@/hooks/use-images";
import type { LibraryImage } from "@/lib/images/types";
import { imageMetadataSchema, type ImageMetadataForm } from "@/lib/schemas";
import { saveImageMetadata } from "@/server/actions/images";
import { ImageListInput } from "./asset-picker";

export function MetadataForm({ image, onDone }: { image: LibraryImage; onDone: () => void }) {
  const defaults: ImageMetadataForm = {
    character_id: str(image.character_id), title: str(image.title), description: str(image.description),
    scene: str(image.scene), location: str(image.location), outfit: str(image.outfit), outfit_id: str(image.outfit_id),
    pose: str(image.pose), expression: str(image.expression), lighting: str(image.lighting),
    camera_angle: str(image.camera_angle), art_style: str(image.art_style),
    identity_version_id: str(image.identity_version_id), provider: str(image.provider), model_name: str(image.model_name),
    prompt: str(image.prompt), negative_prompt: str(image.negative_prompt), seed: str(image.seed),
    generated_at: str(image.generated_at).slice(0, 10), reference_asset_ids: image.reference_asset_ids, tags: image.tag_names,
  };
  return (
    <SchemaForm schema={imageMetadataSchema} defaultValues={defaults} submitLabel="Save details" success="Details saved"
      action={(form) => saveImageMetadata(image.id, form)} onSuccess={onDone} onCancel={onDone}
      footerClassName="sticky bottom-0 -mx-4 border-t bg-popover px-4 py-3">
      <MetadataFields />
    </SchemaForm>
  );
}

function MetadataFields() {
  const options = useLibraryOptions();
  const { control, setValue } = useFormContext<ImageMetadataForm>();
  const character = useWatch({ control, name: "character_id" });
  const outfits = options.outfits.filter((o) => o.character_id === character);
  const versions = options.versions.filter((v) => v.character_id === character);
  return (
    <>
      <TextField name="title" label="Title" />
      <SelectField name="character_id" label="Character" emptyLabel="No character"
        hint="Moving an image to another character resets its review status."
        options={options.characters.map((c) => ({ value: c.id, label: c.name }))}
        onValueChange={() => {
          setValue("outfit_id", "", { shouldDirty: true });
          setValue("identity_version_id", "", { shouldDirty: true });
        }} />
      <TagsField name="tags" label="Tags" suggestions={options.tags} />
      <TextareaField name="description" label="Description" />

      <h3 className="border-t pt-4 text-sm font-semibold">Scene</h3>
      <TextField name="scene" label="Scene" />
      <TextField name="location" label="Location" />
      <TextField name="outfit" label="Outfit" />
      {outfits.length > 0 && (
        <SelectField name="outfit_id" label="Outfit preset" emptyLabel="None" options={outfits.map((o) => ({ value: o.id, label: o.name }))} />
      )}
      <TextField name="pose" label="Pose" />
      <TextField name="expression" label="Expression" />
      <TextField name="lighting" label="Lighting" />
      <TextField name="camera_angle" label="Camera angle" />
      <TextField name="art_style" label="Art style" />

      <h3 className="border-t pt-4 text-sm font-semibold">Generation</h3>
      <div className="grid grid-cols-2 gap-3">
        <TextField name="provider" label="Provider" />
        <TextField name="model_name" label="Model" />
        <TextField name="seed" label="Seed" />
        <TextField name="generated_at" label="Generated on" type="date" />
      </div>
      {versions.length > 0 && (
        <SelectField name="identity_version_id" label="Identity version" emptyLabel="Not set"
          options={versions.map((v) => ({ value: v.id, label: `Version ${v.version_number}` }))} />
      )}
      <TextareaField name="prompt" label="Prompt" rows={5} inputClassName="font-mono text-xs" />
      <TextareaField name="negative_prompt" label="Negative prompt" inputClassName="font-mono text-xs" />
      <Field name="reference_asset_ids" label="Reference images used">
        {() => (
          <Controller control={control} name="reference_asset_ids" render={({ field }) => (
            <ImageListInput value={field.value} onChange={field.onChange} title="Reference images" characterId={character || undefined} />
          )} />
        )}
      </Field>
    </>
  );
}
