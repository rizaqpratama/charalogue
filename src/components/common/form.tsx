"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";
import {
  Controller, FormProvider, useFieldArray, useForm, useFormContext, type DefaultValues, type FieldValues, type Resolver,
} from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

type SchemaFormProps<S extends z.ZodType<unknown, FieldValues>, T> = {
  schema: S;
  defaultValues: z.input<S>;
  action: (values: z.input<S>) => Promise<ActionResult<T>>;
  onSuccess?: (data: T) => void;
  success?: string;
  submitLabel: string;
  onCancel?: () => void;
  /** Disables save until something changes. For edit-in-place forms. */
  requireChanges?: boolean;
  disabled?: boolean;
  className?: string;
  footerClassName?: string;
  children: React.ReactNode;
};

/** A form bound to a shared Zod schema. Validates in the browser and sends raw input to the server. */
export function SchemaForm<S extends z.ZodType<unknown, FieldValues>, T>({
  schema, defaultValues, action, onSuccess, success, submitLabel, onCancel, requireChanges, disabled,
  className, footerClassName, children,
}: SchemaFormProps<S, T>) {
  const { run, pending } = useAction();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never, undefined, { raw: true }) as unknown as Resolver<FieldValues>,
    defaultValues: defaultValues as DefaultValues<FieldValues>,
  });
  const { isDirty } = form.formState;

  const submit = form.handleSubmit((values) => {
    setError(null);
    run(() => action(values as z.input<S>), {
      success,
      onError: setError,
      onSuccess: (data) => {
        form.reset(values);
        onSuccess?.(data);
      },
    });
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className={cn("grid gap-5", className)}
        onSubmit={(event) => {
          // Dialog forms are portalled but still bubble through React to any outer form.
          event.stopPropagation();
          void submit(event);
        }}
      >
        <fieldset disabled={disabled || pending} className="grid min-w-0 gap-5">{children}</fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!disabled && (
          <div className={cn("flex items-center justify-end gap-2", footerClassName)}>
            {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
            <Button type="submit" disabled={pending || (requireChanges && !isDirty)}>
              {pending ? "Saving…" : submitLabel}
            </Button>
          </div>
        )}
      </form>
    </FormProvider>
  );
}

function useFieldError(name: string): string | undefined {
  const { getFieldState, formState } = useFormContext();
  const error = getFieldState(name, formState).error;
  return error?.message ?? (Array.isArray(error) ? error.find(Boolean)?.message : undefined);
}

export function Field({ name, label, hint, className, children }: {
  name: string;
  label: string;
  hint?: string;
  className?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => React.ReactNode;
}) {
  const id = useId();
  const error = useFieldError(name);
  const message = error ?? hint;
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": message ? `${id}-note` : undefined })}
      {message && (
        <p id={`${id}-note`} className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>{message}</p>
      )}
    </div>
  );
}

type FieldProps = { name: string; label: string; hint?: string; className?: string };

export function TextField({ name, label, hint, className, ...props }: FieldProps & Omit<React.ComponentProps<"input">, "name">) {
  const { register } = useFormContext();
  return (
    <Field {...{ name, label, hint, className }}>
      {(aria) => <Input {...aria} {...props} {...register(name)} />}
    </Field>
  );
}

export function TextareaField({ name, label, hint, className, inputClassName, ...props }:
  FieldProps & { inputClassName?: string } & Omit<React.ComponentProps<"textarea">, "name">) {
  const { register } = useFormContext();
  return (
    <Field {...{ name, label, hint, className }}>
      {(aria) => <Textarea rows={3} className={inputClassName} {...aria} {...props} {...register(name)} />}
    </Field>
  );
}

export type Option = { value: string; label: string };
const NONE = "__none__"; // Radix reserves the empty string

export function SelectField({ name, label, hint, className, options, emptyLabel, placeholder, onValueChange }: FieldProps & {
  options: Option[];
  /** Adds a choice that stores an empty value. */
  emptyLabel?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
}) {
  const { control } = useFormContext();
  return (
    <Field {...{ name, label, hint, className }}>
      {(aria) => (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Select
              value={field.value || (emptyLabel ? NONE : "")}
              onValueChange={(value) => {
                const next = value === NONE ? "" : value;
                field.onChange(next);
                onValueChange?.(next);
              }}
            >
              <SelectTrigger {...aria} ref={field.ref} className="w-full"><SelectValue placeholder={placeholder} /></SelectTrigger>
              <SelectContent>
                {emptyLabel && <SelectItem value={NONE}>{emptyLabel}</SelectItem>}
                {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        />
      )}
    </Field>
  );
}

/** Free-form tags: Enter or comma adds, Backspace on an empty input removes the last one. */
export function TagInput({ value, onChange, id, suggestions = [], placeholder = "Add a tag", ...aria }: {
  value: string[];
  onChange: (tags: string[]) => void;
  id?: string;
  suggestions?: string[];
  placeholder?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [draft, setDraft] = useState("");
  const listId = useId();
  const commit = (raw = draft) => {
    const added = raw.split(",").map((t) => t.trim().toLowerCase()).filter((t) => t && !value.includes(t));
    if (added.length) onChange([...value, ...new Set(added)]);
    setDraft("");
  };
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-input bg-transparent p-1 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
      {value.map((tag) => (
        <span key={tag} className="flex h-6 items-center gap-0.5 rounded bg-secondary pr-0.5 pl-2 text-xs">
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            onClick={() => onChange(value.filter((t) => t !== tag))}>
            <XIcon className="size-3" />
          </button>
        </span>
      ))}
      <input
        {...aria} id={id} list={listId} value={draft} maxLength={40} placeholder={value.length ? "" : placeholder}
        className="h-6 min-w-24 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-muted-foreground"
        onChange={(e) => (e.target.value.includes(",") ? commit(e.target.value) : setDraft(e.target.value))}
        onBlur={() => commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
      />
      <datalist id={listId}>{suggestions.filter((s) => !value.includes(s)).map((s) => <option key={s} value={s} />)}</datalist>
    </div>
  );
}

export function TagsField({ suggestions, ...field }: FieldProps & { suggestions?: string[] }) {
  const { control } = useFormContext();
  return (
    <Field hint="Press Enter or comma to add." {...field}>
      {(aria) => (
        <Controller control={control} name={field.name} render={({ field: f }) => (
          <TagInput {...aria} value={f.value} onChange={f.onChange} suggestions={suggestions} />
        )} />
      )}
    </Field>
  );
}

/** Several options from a short list, as toggle chips. */
export function ChipsField({ name, label, hint, className, options, empty }: FieldProps & { options: Option[]; empty: string }) {
  const { control } = useFormContext();
  const error = useFieldError(name);
  return (
    <fieldset className={cn("grid content-start gap-1.5", className)}>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      {options.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
        <Controller control={control} name={name} render={({ field }) => (
          <div className="flex flex-wrap gap-1.5">
            {options.map((o) => {
              const on = field.value.includes(o.value);
              return (
                <button key={o.value} type="button" aria-pressed={on}
                  onClick={() => field.onChange(on ? field.value.filter((v: string) => v !== o.value) : [...field.value, o.value])}
                  className={cn("h-7 rounded-md border px-2.5 text-sm transition-colors",
                    on ? "border-foreground/60 bg-accent" : "text-muted-foreground hover:text-foreground")}>
                  {o.label}
                </button>
              );
            })}
          </div>
        )} />
      )}
      {(error ?? hint) && <p className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>{error ?? hint}</p>}
    </fieldset>
  );
}

export function AttributesField({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const { register, control } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name });
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {fields.map((field, index) => (
        <div key={field.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] items-start gap-2">
          <AttributeInput name={`${name}.${index}.key`} label={`Attribute ${index + 1} name`} placeholder="Name" />
          <Input {...register(`${name}.${index}.value`)} aria-label={`Attribute ${index + 1} value`} placeholder="Value" />
          <Button type="button" variant="ghost" size="icon" aria-label={`Remove attribute ${index + 1}`} onClick={() => remove(index)}>
            <XIcon />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append({ key: "", value: "" })}>
        <PlusIcon /> Add attribute
      </Button>
    </fieldset>
  );
}

function AttributeInput({ name, label, placeholder }: { name: string; label: string; placeholder: string }) {
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <div>
      <Input {...register(name)} aria-label={label} aria-invalid={!!error} placeholder={placeholder} />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Turns nullable database values into form strings. */
export const str = (value: string | number | null | undefined) => (value == null ? "" : String(value));
export const attributesToRows = (value: Record<string, string>) => Object.entries(value).map(([key, v]) => ({ key, value: v }));
