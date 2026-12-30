"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PASSWORD_HELP, normalizeEmail, signupSchema } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = signupSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tjek dine indtastninger.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const normalized = normalizeEmail(parsed.data.email);
      const { error: signUpError } = await supabase.auth.signUp({
        email: normalized,
        password: parsed.data.password,
        options: {
          emailRedirectTo: window.location.origin + "/auth/callback?next=/onboarding",
        },
      });
      if (signUpError) {
        setError("Kunne ikke oprette konto: " + signUpError.message);
        return;
      }
      router.push("/auth/verify?email=" + encodeURIComponent(normalized));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ukendt fejl ved oprettelse.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignup() {
    setError(null);
    try {
      const supabase = createClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/auth/callback" },
      });
      if (oauthErr) setError("Kunne ikke starte Google-login: " + oauthErr.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google-login fejlede.");
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-2xl font-bold text-slate-900">Opret konto</h1>
      <p className="mt-1 text-sm text-slate-600">
        Ingen SMS-verifikation – kun Google eller e-mail med bekræftelse.
      </p>

      <button
        type="button"
        onClick={handleGoogleSignup}
        className="mt-5 flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        Fortsæt med Google
      </button>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <div className="h-px flex-1 bg-slate-200" />
        eller opret med e-mail
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleSignup} className="space-y-4">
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
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Adgangskode
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">{PASSWORD_HELP}</p>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Opretter konto..." : "Opret konto"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Har du allerede en konto?{" "}
        <Link href="/auth/login" className="font-semibold text-slate-900 underline">
          Log ind
        </Link>
      </p>
    </div>
  );
}
