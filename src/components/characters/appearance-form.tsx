"use client";

import { AttributesField, attributesToRows, SchemaForm, str, TextField } from "@/components/common/form";
import { APPEARANCE_FIELDS, toAttributes, type Appearance } from "@/lib/domain";
import { appearanceSchema, type AppearanceForm as Values } from "@/lib/schemas";
import { saveAppearance } from "@/server/actions/characters";

export function AppearanceForm({ appearance, locked }: { appearance: Appearance; locked: boolean }) {
  const defaults = {
    ...Object.fromEntries(APPEARANCE_FIELDS.map((f) => [f.key, str(appearance[f.key])])),
    custom_attributes: attributesToRows(toAttributes(appearance.custom_attributes)),
  } as Values;
  return (
    <SchemaForm schema={appearanceSchema} defaultValues={defaults} submitLabel="Save appearance" success="Appearance saved" requireChanges disabled={locked}
      action={(form) => saveAppearance(appearance.character_id, form)} className="max-w-3xl">
      <div className="grid gap-5 sm:grid-cols-2">
        {APPEARANCE_FIELDS.map((f) => (
          <TextField key={f.key} name={f.key} label={f.label} placeholder={locked ? "Not recorded" : f.placeholder} className={f.key === "distinguishing_features" ? "sm:col-span-2" : undefined} />
        ))}
      </div>
      <AttributesField name="custom_attributes" label="Custom attributes" />
    </SchemaForm>
  );
}
