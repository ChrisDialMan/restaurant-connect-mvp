"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DISCLAIMERS,
  TERMS_VERSION,
  normalizeCvr,
  onboardingSchema,
  type UserRole,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function OnboardingPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("medarbejder");
  const [displayName, setDisplayName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [cvr, setCvr] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = onboardingSchema.safeParse({
      role,
      displayName,
      restaurantName,
      cvr,
      city,
      bio,
      acceptedTerms,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tjek dine oplysninger.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/auth/login");
        return;
      }

      const cleanCvr = role === "restaurant" ? normalizeCvr(cvr) : null;
      const now = new Date().toISOString();

      const { error: updErr } = await supabase
        .from("profiles")
        .update({
          role,
          display_name: parsed.data.displayName,
          restaurant_name: role === "restaurant" ? parsed.data.restaurantName : null,
          cvr: cleanCvr,
          restaurant_status: role === "restaurant" ? "afventer" : "ikke_relevant",
          city: parsed.data.city,
          bio: parsed.data.bio,
          terms_version: TERMS_VERSION,
          terms_accepted_at: now,
          onboarding_completed_at: now,
        })
        .eq("id", user.id);

      if (updErr) {
        setError("Kunne ikke gemme profil: " + updErr.message);
        return;
      }

      router.push("/vagter");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Færdiggør din profil</h1>
        <p className="mt-1 text-sm text-slate-600">
          Vælg din rolle for at komme i gang. Der er ingen SMS-verifikation i MVP.
        </p>
      </div>

      <DisclaimerBanner variant="intermediary" />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {(["medarbejder", "restaurant"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={
                "rounded-xl border p-4 text-left transition " +
                (role === r
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50")
              }
            >
              <span className="block text-sm font-semibold">
                {r === "medarbejder" ? "Jeg søger vagter" : "Jeg er en restaurant"}
              </span>
              <span className={"mt-1 block text-xs " + (role === r ? "text-slate-300" : "text-slate-500")}>
                {r === "medarbejder"
                  ? "Tjener, kok, bartender, opvasker m.m."
                  : "Opret vagter og match med personale"}
              </span>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            {role === "restaurant" ? "Kontaktpersonens navn" : "Dit fulde navn"}
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder={role === "restaurant" ? "Mads Lind" : "Sofie Møller"}
          />
        </div>

        {role === "restaurant" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Restaurantens navn</label>
              <input
                type="text"
                required
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Bistro Nord"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Dansk CVR-nummer (8 cifre)
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={11}
                value={cvr}
                onChange={(e) => setCvr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="12345678"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Format valideres straks; virksomheden godkendes manuelt i drift.
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700">By / bydel</label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="København N"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Kort beskrivelse (valgfri)
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder={
              role === "restaurant"
                ? "Fortæl kort om stedet, gæsterne og stemningen."
                : "Fortæl kort om din erfaring fra restaurationsbranchen."
            }
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span>
            Jeg forstår og accepterer, at {DISCLAIMERS.intermediaryShort} (Vilkår {TERMS_VERSION})
          </span>
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Gemmer profil..." : "Færdiggør og gå til jobfeed"}
        </button>
      </form>
    </div>
  );
}
