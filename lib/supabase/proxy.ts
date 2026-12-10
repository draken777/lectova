// Runs before every page: refreshes the Supabase session and protects private pages.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";

// Pages anyone can open without logging in.
const PUBLIC_PATHS = ["/", "/login", "/signup", "/privacy", "/terms"];
const PUBLIC_PREFIXES = ["/auth/", "/s/", "/opengraph-image"]; // /s/<shareId> = shared note
const AUTH_PAGES = ["/login", "/signup"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response; // lets the app run before .env.local exists

  // Public pages (landing, shared notes, legal) and API routes don't need the login check,
  // so skip it: no waiting on Supabase before they start loading. API routes check login themselves.
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/") || (isPublic(pathname) && !AUTH_PAGES.includes(pathname))) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not remove: this call refreshes an expired session.
  // getClaims checks the login token locally (no trip to Supabase) when the project uses
  // the new signing keys, unlike getUser, which asked Supabase on every single page and click.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c)); // keep refreshed cookies
    return redirect;
  };

  if (!user && !isPublic(pathname)) return redirectTo("/login");
  if (user && AUTH_PAGES.includes(pathname)) return redirectTo("/library");
  return response;
}
