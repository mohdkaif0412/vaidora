import type { NextConfig } from "next";

const missing = ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"].filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(`These settings are missing: ${missing.join(", ")}. Add them to .env.local on your computer, or in Vercel under Settings > Environment Variables, then deploy again. See README.md.`);
}
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const dev = process.env.NODE_ENV === "development";
// Pages are prerendered, so they can't carry a per-request nonce; inline scripts from Next.js need 'unsafe-inline'.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase} https://*.razorpay.com`, "font-src 'self' data:", `connect-src 'self' blob: data: ${supabase} https://*.razorpay.com${dev ? " ws:" : ""}`,
  `frame-src 'self' ${supabase} https://api.razorpay.com https://checkout.razorpay.com`, "object-src 'none'", "base-uri 'self'", "form-action 'self' https://api.razorpay.com", "frame-ancestors 'self'",
].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/**`)],
    // Next.js blocks private addresses by default; only local Supabase needs this.
    dangerouslyAllowLocalIP: /127\.0\.0\.1|localhost/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  experimental: { globalNotFound: true, serverActions: { bodySizeLimit: "20mb" } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
