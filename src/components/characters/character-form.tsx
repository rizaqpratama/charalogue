"use client";

import { useRouter } from "next/navigation";
import { AttributesField, attributesToRows, ChipsField, SchemaForm, str, TagsField, TextareaField, TextField, type Option } from "@/components/common/form";
import { toAttributes, type Character } from "@/lib/domain";
import { characterSchema, type CharacterForm as Values } from "@/lib/schemas";
import { saveCharacter } from "@/server/actions/characters";

export function CharacterForm({ character, tags, universeIds, universes, tagSuggestions }: {
  character?: Character; tags: string[]; universeIds: string[]; universes: Option[]; tagSuggestions: string[];
}) {
  const router = useRouter();
  const c = character;
  const defaults: Values = {
    name: str(c?.name), alias: str(c?.alias), short_description: str(c?.short_description), date_of_birth: str(c?.date_of_birth),
    fictional_age: str(c?.fictional_age), gender: str(c?.gender), nationality: str(c?.nationality), occupation: str(c?.occupation),
    height_cm: str(c?.height_cm), weight_kg: str(c?.weight_kg), personality: str(c?.personality), mbti: str(c?.mbti),
    biography: str(c?.biography), backstory: str(c?.backstory), interests: str(c?.interests), likes: str(c?.likes), dislikes: str(c?.dislikes),
    universe_ids: universeIds, tags, custom_attributes: attributesToRows(toAttributes(c?.custom_attributes)),
  };
  const heading = "border-t pt-5 text-sm font-semibold";
  return (
    <SchemaForm schema={characterSchema} defaultValues={defaults} submitLabel={c ? "Save profile" : "Create character"} success={c ? "Profile saved" : "Character created"}
      action={(form) => saveCharacter(c?.id ?? null, form)} onSuccess={({ id }) => router.push(`/characters/${id}`)} onCancel={() => router.back()}
      className="max-w-2xl" footerClassName="sticky bottom-0 border-t bg-background py-3">
      <TextField name="name" label="Full name" autoFocus={!c} />
      <TextareaField name="short_description" label="Short description" hint="Shown on cards. Up to 280 characters." rows={2} />
      <TagsField name="tags" label="Tags" suggestions={tagSuggestions} />
      <ChipsField name="universe_ids" label="Universes" options={universes} empty="You haven't created a universe yet." />

      <h2 className={heading}>Details</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="alias" label="Alias or nickname" />
        <TextField name="occupation" label="Occupation" />
        <TextField name="date_of_birth" label="Date of birth" type="date" />
        <TextField name="fictional_age" label="Fictional age" placeholder="27, or 300 in elf years" />
        <TextField name="gender" label="Gender" />
        <TextField name="nationality" label="Nationality" />
        <TextField name="height_cm" label="Height (cm)" inputMode="decimal" />
        <TextField name="weight_kg" label="Weight (kg, optional)" inputMode="decimal" />
        <TextField name="mbti" label="MBTI (optional)" placeholder="INFJ" maxLength={4} />
      </div>

      <h2 className={heading}>Character</h2>
      <TextareaField name="personality" label="Personality" />
      <TextareaField name="biography" label="Biography" rows={5} />
      <TextareaField name="backstory" label="Backstory" rows={6} />
      <TextareaField name="interests" label="Interests" rows={2} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextareaField name="likes" label="Likes" />
        <TextareaField name="dislikes" label="Dislikes" />
      </div>
      <AttributesField name="custom_attributes" label="Custom attributes" hint="Anything else worth tracking, such as a blood type or signature drink." />
    </SchemaForm>
  );
}
