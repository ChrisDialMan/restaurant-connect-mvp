"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function VerifyContent() {
  const params = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: otpErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.trim(),
        type: "signup",
      });
      if (otpErr) {
        setError("Ugyldig eller udløbet kode. Brug linket i mailen eller bed om en ny.");
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bekræftelse fejlede.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setMessage(null);
    if (!email.trim()) {
      setError("Indtast din e-mailadresse først.");
      return;
    }
    const supabase = createClient();
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin + "/auth/callback?next=/onboarding" },
    });
    if (resendErr) setError("Kunne ikke gensende: " + resendErr.message);
    else setMessage("Ny bekræftelsesmail sendt! Tjek din indbakke (lokalt: http://127.0.0.1:54324).");
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Bekræft din e-mail</h1>
      <p className="text-sm text-slate-600">
        Vi har sendt en bekræftelsesmail til dig. Klik på linket i mailen – eller indtast den
        6-cifrede kode nedenfor – før du kan fortsætte.
      </p>
      <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-700">
        Kører du lokalt med Supabase CLI? Alle mails lander gratis i Inbucket/Mailpit på{" "}
        <code className="font-mono font-semibold">http://127.0.0.1:54324</code>.
      </p>

      <form onSubmit={handleVerifyCode} className="space-y-3">
        <div>
          <label htmlFor="v-email" className="block text-sm font-medium text-slate-700">
            E-mail
          </label>
          <input
            id="v-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="v-code" className="block text-sm font-medium text-slate-700">
            6-cifret kode (hvis din mail indeholder en kode)
          </label>
          <input
            id="v-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tracking-widest"
            placeholder="123456"
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {message && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading || code.length < 6}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Bekræfter..." : "Bekræft med kode"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Gensend bekræftelsesmail
      </button>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-slate-500">Indlæser...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
