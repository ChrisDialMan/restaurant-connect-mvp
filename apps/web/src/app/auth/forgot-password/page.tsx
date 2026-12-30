"use client";

import Link from "next/link";
import { useState } from "react";
import { normalizeEmail } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
      redirectTo: window.location.origin + "/auth/callback?next=/auth/reset-password",
    });
    if (resetErr) setError(resetErr.message);
    else setSent(true);
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Nulstil adgangskode</h1>
      {sent ? (
        <div className="space-y-3 text-sm text-slate-700">
          <p>
            Hvis der findes en konto med den e-mail, har vi sendt et link til at vælge en ny
            adgangskode.
          </p>
          <Link href="/auth/login" className="inline-block font-semibold text-slate-900 underline">
            Tilbage til login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Send nulstillingslink
          </button>
        </form>
      )}
    </div>
  );
}
