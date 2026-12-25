import "server-only";
import { headers } from "next/headers";
import { adminClient } from "@/lib/supabase/server";

const LIMITS = {
  "otp-send": { max: 5, seconds: 900 },
  "otp-verify": { max: 8, seconds: 900 },
  "staff-login": { max: 8, seconds: 900 },
  upload: { max: 10, seconds: 3600 },
  checkout: { max: 10, seconds: 600 },
} as const;

/** Counts one attempt against each key (say, an email and an IP). False means stop. */
export async function withinLimit(bucket: keyof typeof LIMITS, ...keys: string[]) {
  const { max, seconds } = LIMITS[bucket];
  const db = adminClient();
  const results = await Promise.all(
    keys.map((key) => db.rpc("rate_limit_hit", {
      p_bucket: bucket, p_key: key,
      // Many people can share one IP on Indian mobile networks, so IP limits are looser.
      p_max: key.startsWith("ip:") ? max * 10 : max, p_window_seconds: seconds,
    })),
  );
  return results.every(({ data, error }) => {
    if (error) throw error;
    return data;
  });
}

export async function clientIp() {
  const h = await headers();
  return `ip:${h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"}`;
}
