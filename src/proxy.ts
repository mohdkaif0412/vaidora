import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

/**
 * Routes "/" to the English pages, refreshes the session cookie, and turns away signed-out
 * visitors early. This is a convenience, not the security boundary: pages, actions and RLS all check again.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const isUnlocalised = isAdmin || pathname.startsWith("/auth/");

  // Social images keep their real address.
  if (pathname.includes("/opengraph-image")) return NextResponse.next();

  if (/^\/en(\/|$)/.test(pathname)) {
    return NextResponse.redirect(new URL((pathname.slice(3) || "/") + search, request.url), 308);
  }

  const respond = () => {
    if (isUnlocalised || /^\/hi(\/|$)/.test(pathname)) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
    return NextResponse.rewrite(url, { request });
  };

  let response = respond();
  let signedIn = false;
  if (request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          for (const { name, value } of all) request.cookies.set(name, value);
          response = respond();
          for (const { name, value, options } of all) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }

  if (!signedIn && isAdmin && pathname !== "/admin/login") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  const account = /^(\/hi)?\/account(\/|$)/.exec(pathname);
  if (!signedIn && account) {
    return NextResponse.redirect(new URL(`${account[1] ?? ""}/login?next=${encodeURIComponent(pathname)}`, request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|api/|icon\\.svg|robots\\.txt|sitemap\\.xml|opengraph-image|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|txt|woff2|glb|hdr)$).*)"],
};
