"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useConfirm } from "@/components/common/confirm";
import { SchemaForm, SelectField, str, TextareaField, TextField } from "@/components/common/form";
import { Section } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAction } from "@/hooks/use-action";
import { labelOptions, RELATIONSHIP_TYPES } from "@/lib/domain";
import { circleLayout, edgeCurve, type Point } from "@/lib/graph";
import { relationshipSchema, type RelationshipForm } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { deleteRelationship, saveRelationship } from "@/server/actions/library";
import type { Relationship, UniverseMember } from "@/server/repositories/library";

const labelOf = (r: Relationship) => (r.type === "custom" ? r.custom_label : RELATIONSHIP_TYPES[r.type]);
const WIDTH = 760;
const HEIGHT = 440;

export function Relationships({ members, relationships }: { members: UniverseMember[]; relationships: Relationship[] }) {
  const [editing, setEditing] = useState<Relationship | "new" | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? "";
  const shown = focus ? relationships.filter((r) => r.from_character_id === focus || r.to_character_id === focus) : relationships;
  const initial = editing === "new" || !editing ? null : editing;
  const remove = async (r: Relationship) => {
    if (await confirm({ title: "Remove this relationship?", description: `${nameOf(r.from_character_id)} and ${nameOf(r.to_character_id)} will no longer be linked as ${labelOf(r)?.toLowerCase()}.`, action: "Remove" }))
      run(() => deleteRelationship(r.id), { success: "Relationship removed" });
  };
  return (
    <Section title="Relationships" action={members.length > 1 && <Button variant="outline" onClick={() => setEditing("new")}><PlusIcon /> Add relationship</Button>}>
      {members.length < 2 ? <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">Add at least two characters to connect them.</p> : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Graph members={members} relationships={relationships} focus={focus} onFocus={setFocus} />
          <div>
            <p className="mb-1 text-sm text-muted-foreground">{focus ? <>{nameOf(focus)} <button type="button" className="ml-1 text-foreground underline underline-offset-3" onClick={() => setFocus(null)}>Show all</button></> : "Select a character to focus. Drag to rearrange."}</p>
            <ul className="divide-y">
              {shown.map((r) => (
                <li key={r.id} className="flex items-center gap-1 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{nameOf(r.from_character_id)} and {nameOf(r.to_character_id)}</p>
                    <p className="truncate text-muted-foreground">{labelOf(r)}{r.notes && `: ${r.notes}`}</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label="Edit relationship" onClick={() => setEditing(r)}><PencilIcon /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Remove relationship" disabled={pending} onClick={() => void remove(r)}><Trash2Icon /></Button>
                </li>
              ))}
              {shown.length === 0 && <li className="py-2 text-sm text-muted-foreground">No relationships yet.</li>}
            </ul>
          </div>
        </div>
      )}
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{initial ? "Edit relationship" : "Add relationship"}</DialogTitle><DialogDescription>How two characters are connected.</DialogDescription></DialogHeader>
          {editing && (
            <SchemaForm schema={relationshipSchema} submitLabel="Save relationship" onCancel={() => setEditing(null)} onSuccess={() => setEditing(null)}
              defaultValues={{ from_character_id: initial?.from_character_id ?? focus ?? "", to_character_id: str(initial?.to_character_id), type: initial?.type ?? "friend", custom_label: str(initial?.custom_label), notes: str(initial?.notes) } satisfies RelationshipForm}
              action={(form) => saveRelationship(initial?.id ?? null, form)}>
              <RelationshipFields members={members} />
            </SchemaForm>
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}

function RelationshipFields({ members }: { members: UniverseMember[] }) {
  const { control } = useFormContext<RelationshipForm>();
  const type = useWatch({ control, name: "type" });
  const options = members.map((m) => ({ value: m.id, label: m.name }));
  return (
    <>
      <SelectField name="from_character_id" label="Character" options={options} placeholder="Choose a character" />
      <SelectField name="type" label="Relationship" options={labelOptions(RELATIONSHIP_TYPES)} />
      {type === "custom" && <TextField name="custom_label" label="Custom label" placeholder="Former apprentice" />}
      <SelectField name="to_character_id" label="With" options={options} placeholder="Choose a character" />
      <TextareaField name="notes" label="Notes" rows={2} />
    </>
  );
}

function Graph({ members, relationships, focus, onFocus }: { members: UniverseMember[]; relationships: Relationship[]; focus: string | null; onFocus: (id: string | null) => void }) {
  const base = useMemo(() => circleLayout(members.map((m) => m.id), WIDTH, HEIGHT), [members]);
  const [moved, setMoved] = useState<Record<string, Point>>({});
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; travelled: boolean } | null>(null);
  const at = (id: string) => moved[id] ?? base.get(id)!;
  const pairs = useMemo(() => {
    const groups = new Map<string, Relationship[]>();
    relationships.forEach((r) => {
      const key = [r.from_character_id, r.to_character_id].sort().join();
      groups.set(key, [...(groups.get(key) ?? []), r]);
    });
    return [...groups.values()];
  }, [relationships]);
  const linked = new Set(relationships.filter((r) => r.from_character_id === focus || r.to_character_id === focus).flatMap((r) => [r.from_character_id, r.to_character_id]));

  return (
    <svg ref={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="bg-stage w-full rounded-lg" role="group" aria-label="Relationship graph"
      onPointerMove={(e) => {
        const active = drag.current;
        const matrix = svg.current?.getScreenCTM();
        if (!active || !matrix) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
        active.travelled ||= Math.hypot(p.x - at(active.id).x, p.y - at(active.id).y) > 4;
        if (active.travelled) setMoved((m) => ({ ...m, [active.id]: { x: Math.min(WIDTH - 30, Math.max(30, p.x)), y: Math.min(HEIGHT - 44, Math.max(30, p.y)) } }));
      }}>
      {pairs.flatMap((group) => group.map((r, i) => {
        // Draw every edge of a pair in the same direction so their curves fan out.
        const [from, to] = [r.from_character_id, r.to_character_id].sort();
        const { path, label } = edgeCurve(at(from), at(to), i, group.length);
        const dim = focus && r.from_character_id !== focus && r.to_character_id !== focus;
        return (
          <g key={r.id} className={cn("transition-opacity", dim && "opacity-15")}>
            <path d={path} fill="none" className="stroke-muted-foreground/60" strokeWidth={1.5} />
            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground stroke-canvas text-[12px]" strokeWidth={5} paintOrder="stroke">{labelOf(r)}</text>
          </g>
        );
      }))}
      {members.map((m) => {
        const p = at(m.id);
        return (
          <g key={m.id} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={0} aria-pressed={focus === m.id} aria-label={m.name}
            className={cn("cursor-pointer touch-none transition-opacity", focus && focus !== m.id && !linked.has(m.id) && "opacity-30")}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: m.id, travelled: false }; }}
            onPointerUp={() => { if (drag.current && !drag.current.travelled) onFocus(focus === m.id ? null : m.id); drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onFocus(focus === m.id ? null : m.id); } }}>
            <clipPath id={`clip-${m.id}`}><circle r={25} /></clipPath>
            <circle r={27} className={cn("fill-secondary", focus === m.id ? "stroke-ring" : "stroke-border")} strokeWidth={2} />
            {m.image_url ? <image href={m.image_url} x={-25} y={-25} width={50} height={50} preserveAspectRatio="xMidYMin slice" clipPath={`url(#clip-${m.id})`} />
              : <text textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[15px] font-medium">{m.name.slice(0, 1)}</text>}
            <text y={42} textAnchor="middle" className="fill-foreground stroke-canvas text-[13px]" strokeWidth={4} paintOrder="stroke">{m.name.length > 22 ? `${m.name.slice(0, 21)}…` : m.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

