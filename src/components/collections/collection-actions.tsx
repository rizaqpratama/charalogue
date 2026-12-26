"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/common/confirm";
import { SchemaForm, str, TextareaField, TextField } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAction } from "@/hooks/use-action";
import { collectionSchema } from "@/lib/schemas";
import { deleteCollection, saveCollection } from "@/server/actions/library";

type Collection = { id: string; name: string; description: string | null };

export function CollectionDialog({ collection, children }: { collection?: Collection; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children ?? <Button><PlusIcon /> New collection</Button>}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{collection ? "Edit collection" : "New collection"}</DialogTitle><DialogDescription>An image can belong to any number of collections.</DialogDescription></DialogHeader>
        <SchemaForm schema={collectionSchema} defaultValues={{ name: str(collection?.name), description: str(collection?.description) }} submitLabel={collection ? "Save collection" : "Create collection"}
          action={(form) => saveCollection(collection?.id ?? null, form)} onCancel={() => setOpen(false)}
          onSuccess={({ id }) => { setOpen(false); if (!collection) router.push(`/collections/${id}`); }}>
          <TextField name="name" label="Name" autoFocus />
          <TextareaField name="description" label="Description" />
        </SchemaForm>
      </DialogContent>
    </Dialog>
  );
}

export function CollectionActions({ collection }: { collection: Collection }) {
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const router = useRouter();
  const remove = async () => {
    if (await confirm({ title: `Delete ${collection.name}?`, description: "Only the collection is deleted. Its images stay in your library.", action: "Delete collection" }))
      run(() => deleteCollection(collection.id), { success: "Collection deleted", onSuccess: () => router.push("/collections") });
  };
  return (
    <>
      <CollectionDialog collection={collection}><Button variant="outline"><PencilIcon /> Edit</Button></CollectionDialog>
      <Button variant="ghost" size="icon" aria-label="Delete collection" disabled={pending} onClick={() => void remove()}><Trash2Icon /></Button>
    </>
  );
}
