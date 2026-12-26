import { NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { unwrap } from "@/server/action";
import { listCharacterOptions } from "@/server/repositories/characters";
import { listCollectionOptions, listTags } from "@/server/repositories/library";

/** Choices for image filters and forms, fetched once and shared by every gallery. */
export async function GET() {
  if (!(await getUser())) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  const db = await createClient();
  try {
    const [characters, collections, tags, outfits, versions] = await Promise.all([
      listCharacterOptions(db), listCollectionOptions(db), listTags(db),
      db.from("outfits").select("id,name,character_id").order("name"),
      db.from("character_identity_versions").select("id,version_number,character_id").order("version_number", { ascending: false }),
    ]);
    return NextResponse.json(
      { characters, collections, tags, outfits: unwrap(outfits), versions: unwrap(versions) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "We couldn't load your library." }, { status: 500 });
  }
}
