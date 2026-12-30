"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { normalizeEmail } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD_HINT } from "@/lib/demo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (authError) {
        if (authError.message.toLowerCase().includes("email not confirmed")) {
          router.push("/auth/verify?email=" + encodeURIComponent(normalizeEmail(email)));
          return;
        }
        setError("Forkert e-mail eller adgangskode. Tjek dine oplysninger og prøv igen.");
        return;
      }
      if (!data.user?.email_confirmed_at) {
        router.push("/auth/verify?email=" + encodeURIComponent(normalizeEmail(email)));
        return;
      }
      const { data: prof } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", data.user.id)
        .single();
      router.push(prof?.onboarding_completed_at ? "/vagter" : "/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ukendt fejl ved login.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    try {
      const supabase = createClient();
      const redirectTo = window.location.origin + "/auth/callback";
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthErr) setError("Kunne ikke starte Google-login: " + oauthErr.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google-login fejlede.");
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">Log ind</h1>
        <p className="mt-1 text-sm text-slate-600">
          Brug Google eller din e-mail og adgangskode.
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Fortsæt med Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          eller med e-mail
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              placeholder="dig@eksempel.dk"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Adgangskode
              </label>
              <Link href="/auth/forgot-password" className="text-xs text-slate-600 underline">
                Glemt adgangskode?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Logger ind..." : "Log ind"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          Ny bruger?{" "}
          <Link href="/auth/signup" className="font-semibold text-slate-900 underline">
            Opret konto
          </Link>
        </p>

        <p className="mt-4 rounded-md bg-slate-50 p-2.5 text-[11px] text-slate-500">
          Note til iOS-mobilapp (næste fase): Når Google Sign-In tilbydes på iPhone, kræver Apples
          App Store-retningslinje 4.8 også &quot;Log ind med Apple&quot;.
        </p>
      </div>

      {/* Hurtig lokal demo-hjælper */}
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-600">
        <p className="font-semibold text-slate-800">Lokal demo (efter supabase db reset)</p>
        <p className="mt-0.5">Klik på en demo-konto for at udfylde felterne (kode: {DEMO_PASSWORD_HINT}):</p>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword(DEMO_PASSWORD_HINT);
              }}
              className="rounded border border-slate-200 px-2 py-1.5 text-left hover:bg-slate-50"
            >
              <span className="block font-medium text-slate-800">{acc.email}</span>
              <span className="text-[11px] text-slate-500">{acc.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
