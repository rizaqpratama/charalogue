import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { approvalStatus, id } from "@/lib/schemas";
import { createClient, getUser } from "@/lib/supabase/server";
import { listImages } from "@/server/repositories/images";

const querySchema = z.object({
  q: z.string().max(200).optional(),
  character: id.optional(),
  collection: id.optional(),
  status: approvalStatus.optional(),
  tag: z.string().max(40).optional(),
  favorite: z.literal("1").transform(() => true).optional(),
  sort: z.enum(["newest", "oldest", "title"]).optional(),
  ids: z.string().transform((v) => v.split(",")).pipe(z.array(id).max(100)).optional(),
  offset: z.coerce.number().int().min(0).default(0),
});

export async function GET(request: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });
  const { offset, ...filters } = parsed.data;
  try {
    return NextResponse.json(await listImages(await createClient(), filters, offset), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "We couldn't load these images." }, { status: 500 });
  }
}
