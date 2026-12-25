import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  NEXT_PUBLIC_PHONE_OTP_ENABLED: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});

// Listed one by one because Next.js only inlines literal process.env.NEXT_PUBLIC_* reads.
const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_PHONE_OTP_ENABLED: process.env.NEXT_PUBLIC_PHONE_OTP_ENABLED,
});
if (!parsed.success) {
  throw new Error(`Check .env.local. ${z.prettifyError(parsed.error)}`);
}
export const env = parsed.data;
