"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PASSWORD_HELP, validatePassword } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const valErr = validatePassword(password);
    if (valErr) {
      setError(valErr);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error: updErr } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updErr) setError(updErr.message);
    else router.push("/vagter");
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Vælg ny adgangskode</h1>
      <form onSubmit={handleUpdate} className="space-y-4">
        <div>
          <label htmlFor="rp-pw" className="block text-sm font-medium text-slate-700">
            Ny adgangskode
          </label>
          <input
            id="rp-pw"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-slate-500">{PASSWORD_HELP}</p>
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Gemmer..." : "Gem ny adgangskode"}
        </button>
      </form>
    </div>
  );
}
