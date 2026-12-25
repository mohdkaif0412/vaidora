import { timingSafeEqual } from "node:crypto";
import { deliverQueue } from "@/lib/notify";
import { adminClient } from "@/lib/supabase/server";

/** Queues refill reminders and sends waiting messages. Vercel Cron adds the Authorization header itself. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) return new Response("Unauthorized", { status: 401 });
  const { data: refills, error } = await adminClient().rpc("queue_refill_reminders");
  if (error) throw error;
  return Response.json({ refills, sent: await deliverQueue() });
}
