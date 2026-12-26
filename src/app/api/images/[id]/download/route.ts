import { NextResponse } from "next/server";
import { BUCKET } from "@/lib/images/validation";
import { id as uuid } from "@/lib/schemas";
import { createClient, getUser } from "@/lib/supabase/server";

/** Redirects to a short-lived URL that downloads the untouched original under its own file name. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getUser())) return NextResponse.json({ error: "Sign in to download." }, { status: 401 });
  if (!uuid.safeParse(id).success) return NextResponse.json({ error: "Image not found." }, { status: 404 });
  const db = await createClient();
  const { data: image } = await db.from("image_assets").select("storage_path,file_name").eq("id", id).maybeSingle();
  if (!image) return NextResponse.json({ error: "Image not found." }, { status: 404 });
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(image.storage_path, 60, { download: image.file_name });
  if (error) return NextResponse.json({ error: "The original file is missing." }, { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
