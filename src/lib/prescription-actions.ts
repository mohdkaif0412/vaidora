"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { clientIp, withinLimit } from "@/lib/rate-limit";
import { RX_MAX_BYTES, RX_TYPES } from "@/lib/schemas";
import { adminClient, userClient } from "@/lib/supabase/server";
import type { Result } from "@/lib/shop-actions";

/** Gives the browser a one-time link to upload straight to the private bucket. Large files never pass through our server. */
export async function startUpload(mime: string, size: number): Promise<Result<{ path: string; token: string }>> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  if (!z.enum(RX_TYPES).safeParse(mime).success) return { error: "type" };
  if (size > RX_MAX_BYTES) return { error: "size" };
  if (!(await withinLimit("upload", user.id, await clientIp()))) return { error: "limit" };
  const path = `${user.id}/${randomUUID()}`;
  const { data, error } = await adminClient().storage.from("prescriptions").createSignedUploadUrl(path);
  if (error) return { error: "failed" };
  return { path, token: data.token };
}

function sniff(b: Uint8Array): (typeof RX_TYPES)[number] | null {
  const starts = (...sig: number[]) => sig.every((v, i) => b[i] === v);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  return null;
}

/** Records the file only after checking its real contents, not the type the browser claimed. */
export async function finishUpload(path: string, orderId?: string): Promise<Result<{ id: string }>> {
  const user = await getUser();
  if (!user) return { error: "SIGN_IN" };
  if (!z.string().regex(new RegExp(`^${user.id}/[0-9a-f-]{36}$`)).safeParse(path).success) return { error: "failed" };
  const bucket = adminClient().storage.from("prescriptions");
  const { data: file } = await bucket.download(path);
  if (!file) return { error: "failed" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime || bytes.length > RX_MAX_BYTES) {
    await bucket.remove([path]);
    return { error: mime ? "size" : "content" };
  }
  let order_id: string | null = null;
  if (orderId) {
    // Read as the customer, so RLS proves the order is theirs.
    const { data } = await (await userClient()).from("orders").select("id").eq("id", z.uuid().parse(orderId)).eq("user_id", user.id).eq("status", "rx_review").maybeSingle();
    order_id = data?.id ?? null;
  }
  const { data, error } = await adminClient().from("prescriptions")
    .insert({ user_id: user.id, file_path: path, mime, size_bytes: bytes.length, order_id }).select("id").single();
  if (error) return { error: "failed" };
  refresh();
  return { id: data.id };
}
