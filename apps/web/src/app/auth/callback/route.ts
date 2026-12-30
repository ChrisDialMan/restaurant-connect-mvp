import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/vagter";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      if (next === "/auth/reset-password") {
        return NextResponse.redirect(origin + next);
      }
      const { data: prof } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", data.user.id)
        .single();
      const target = prof?.onboarding_completed_at ? next : "/onboarding";
      return NextResponse.redirect(origin + target);
    }
  }

  return NextResponse.redirect(origin + "/auth/login");
}
