// Where the emailed login link lands: turns the link into a session, then redirects.
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Only allow redirects within this site.
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  const fail = (reason: string) => {
    console.error("[auth/confirm] sign-in failed:", reason);
    return NextResponse.redirect(`${origin}/login?error=link&reason=${encodeURIComponent(reason)}`);
  };

  // Supabase itself rejected the link (e.g. expired or already used).
  const linkError = searchParams.get("error_description") ?? searchParams.get("error");
  if (linkError) return fail(linkError);

  const supabase = await createClient();
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return fail(`${error.name}: ${error.message}`);
  }
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return fail(`${error.name}: ${error.message}`);
  }
  return fail("The link had no sign-in code");
}
