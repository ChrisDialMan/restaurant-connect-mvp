"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  SHIFT_ROLE_LABELS,
  createShiftSchema,
  type ShiftRoleCategory,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function OpretVagtPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [roleCategory, setRoleCategory] = useState<ShiftRoleCategory>("tjener");
  const [area, setArea] = useState("");
  const [addressHint, setAddressHint] = useState("");
  const [shiftDate, setShiftDate] = useState("");
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("23:00");
  const [hourlyRate, setHourlyRate] = useState("185");
  const [isUrgent, setIsUrgent] = useState(false);
  const [dressCode, setDressCode] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedRate = hourlyRate.trim() ? Number(hourlyRate.replace(",", ".")) : null;
    const parsed = createShiftSchema.safeParse({
      title,
      role_category: roleCategory,
      area,
      address_hint: addressHint,
      shift_date: shiftDate,
      start_time: startTime,
      end_time: endTime,
      informational_hourly_rate_dkk: parsedRate,
      is_urgent: isUrgent,
      dress_code: dressCode,
      description,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tjek felterne og prøv igen.");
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

      const rateOre = parsed.data.informational_hourly_rate_dkk
        ? Math.round(parsed.data.informational_hourly_rate_dkk * 100)
        : null;

      const { data, error: insErr } = await supabase
        .from("shifts")
        .insert({
          restaurant_id: user.id,
          title: parsed.data.title,
          role_category: parsed.data.role_category,
          area: parsed.data.area,
          address_hint: parsed.data.address_hint,
          shift_date: parsed.data.shift_date,
          start_time: parsed.data.start_time,
          end_time: parsed.data.end_time,
          informational_hourly_rate_ore: rateOre,
          is_urgent: parsed.data.is_urgent,
          dress_code: parsed.data.dress_code,
          description: parsed.data.description,
        })
        .select("id")
        .single();

      if (insErr) {
        setError("Kunne ikke oprette vagt (kræver restaurant-profil): " + insErr.message);
        return;
      }

      router.push("/vagter/" + data.id);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Opret vagtopslag</h1>
        <p className="text-sm text-slate-600">
          Beskriv vagten klart – aftale og afregning sker direkte mellem jer og medarbejderen.
        </p>
      </div>

      <DisclaimerBanner variant="agreement" />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700">Overskrift</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Fx Aftentjener til travl fredagsservice"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Rolle</label>
            <select
              value={roleCategory}
              onChange={(e) => setRoleCategory(e.target.value as ShiftRoleCategory)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {(Object.keys(SHIFT_ROLE_LABELS) as ShiftRoleCategory[]).map((key) => (
                <option key={key} value={key}>
                  {SHIFT_ROLE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Bydel / område</label>
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="København N"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">Dato</label>
            <input
              type="date"
              required
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Start</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Slut</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Vejledende timeløn i kr. (valgfri)
            </label>
            <input
              type="number"
              min={100}
              max={2000}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Kun oplysning – platformen håndterer ikke løn.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Gade / område-hint (valgfri)
            </label>
            <input
              type="text"
              value={addressHint}
              onChange={(e) => setAddressHint(e.target.value)}
              placeholder="Nørrebrogade"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Påklædning (valgfri)</label>
          <input
            type="text"
            value={dressCode}
            onChange={(e) => setDressCode(e.target.value)}
            placeholder="Fx sort skjorte og mørke sko"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Beskrivelse</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Fortæl om opgaver, mødetid til intro, forventninger m.m."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isUrgent}
            onChange={(e) => setIsUrgent(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Markér som akut vagt
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Opretter vagt..." : "Offentliggør vagt"}
        </button>
      </form>
    </div>
  );
}
