"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SchemaForm, str, TextareaField, TextField } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { universeSchema } from "@/lib/schemas";
import type { Tables } from "@/lib/supabase/database.types";
import { saveUniverse } from "@/server/actions/library";

export function UniverseDialog({ universe: u, children }: { universe?: Tables<"universes">; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children ?? <Button><PlusIcon /> New universe</Button>}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{u ? "Edit universe" : "New universe"}</DialogTitle><DialogDescription>The shared setting your characters live in.</DialogDescription></DialogHeader>
        <SchemaForm schema={universeSchema} submitLabel={u ? "Save universe" : "Create universe"} onCancel={() => setOpen(false)}
          defaultValues={{ name: str(u?.name), genre: str(u?.genre), description: str(u?.description), worldbuilding_notes: str(u?.worldbuilding_notes) }}
          action={(form) => saveUniverse(u?.id ?? null, form)} onSuccess={({ id }) => { setOpen(false); if (!u) router.push(`/universes/${id}`); }}>
          <TextField name="name" label="Name" autoFocus />
          <TextField name="genre" label="Genre" placeholder="Solarpunk mystery" />
          <TextareaField name="description" label="Description" />
          <TextareaField name="worldbuilding_notes" label="Worldbuilding notes" rows={8} />
        </SchemaForm>
      </DialogContent>
    </Dialog>
  );
}
