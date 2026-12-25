import type { NextRequest } from "next/server";
import { publicClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return Response.json([]);
  const { data, error } = await publicClient().rpc("search_products", { p_q: q, p_limit: 6 });
  if (error) throw error;
  return Response.json(
    data.map(({ slug, name, composition, pack_size, schedule, price }) => ({ slug, name, composition, pack_size, schedule, price })),
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } },
  );
}
