import { z } from "zod";
import { userClient } from "@/lib/supabase/server";

/** Redirects to a link that works for 60 seconds. RLS decides who may see the row and the file. */
export async function GET(_: Request, { params }: RouteContext<"/api/prescriptions/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response("Not found", { status: 404 });
  const db = await userClient();
  const { data: row } = await db.from("prescriptions").select("file_path").eq("id", id.data).maybeSingle();
  if (!row) return new Response("Not found", { status: 404 });
  const { data, error } = await db.storage.from("prescriptions").createSignedUrl(row.file_path, 60);
  if (error) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 302, headers: { Location: data.signedUrl, "Cache-Control": "private, no-store" } });
}
