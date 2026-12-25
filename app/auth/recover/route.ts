import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The reset email brings the user here with a one-time code, which signs them in.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/reset-password", url));
  }
  return NextResponse.redirect(new URL("/forgot-password?expired=1", url));
}
