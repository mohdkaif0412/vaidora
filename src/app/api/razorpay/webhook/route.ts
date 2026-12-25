import { deliverSoon } from "@/lib/notify";
import { handleWebhook } from "@/lib/payments";

export async function POST(request: Request) {
  const raw = await request.text();
  const { status, result } = await handleWebhook(raw, request.headers.get("x-razorpay-signature"), request.headers.get("x-razorpay-event-id"));
  if (status === 200) deliverSoon();
  return Response.json({ result }, { status });
}
