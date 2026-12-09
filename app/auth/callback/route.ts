// Google sign-in and email confirmation links land here with a ?code=…
// We swap the code for a session cookie, then send the user on.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/library";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/library";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Google sign-ups come back here with next=/library. If this account has no
      // classes yet, it hasn't been set up, so show onboarding (semester + classes)
      // first — the same flow email sign-ups get. Returning users with classes go
      // straight on.
      if (next === "/library" && data.user) {
        const { count, error: countError } = await supabase
          .from("classes")
          .select("id", { count: "exact", head: true })
          .eq("user_id", data.user.id);
        if (!countError && count === 0) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
