"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  SHIFT_ROLE_LABELS,
  formatOreAsDkk,
  type Profile,
  type Shift,
  type ShiftRoleCategory,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatDanishDate, formatShortTime } from "@/lib/format";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

type ShiftWithRestaurant = Shift & {
  restaurant?: Pick<Profile, "id" | "display_name" | "restaurant_name" | "city" | "restaurant_status"> | null;
};

export default function JobfeedPage() {
  const [shifts, setShifts] = useState<ShiftWithRestaurant[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [areaFilter, setAreaFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("alle");
  const [dateFilter, setDateFilter] = useState("");
  const [urgentOnly, setUrgentOnly] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (active && prof) setProfile(prof as Profile);
      }

      const { data } = await supabase
        .from("shifts")
        .select(
          "*, restaurant:profiles!shifts_restaurant_id_fkey(id, display_name, restaurant_name, city, restaurant_status)"
        )
        .eq("status", "aaben")
        .order("is_urgent", { ascending: false })
        .order("shift_date", { ascending: true });

      if (active) {
        setShifts((data as ShiftWithRestaurant[]) ?? []);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return shifts.filter((s) => {
      if (areaFilter.trim() && !s.area.toLowerCase().includes(areaFilter.trim().toLowerCase())) {
        return false;
      }
      if (roleFilter !== "alle" && s.role_category !== roleFilter) return false;
      if (dateFilter && s.shift_date !== dateFilter) return false;
      if (urgentOnly && !s.is_urgent) return false;
      return true;
    });
  }, [shifts, areaFilter, roleFilter, dateFilter, urgentOnly]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jobfeed – åbne vagter</h1>
          <p className="text-sm text-slate-600">
            Find ledige vagter eller opslag direkte fra danske restauranter.
          </p>
        </div>
        {profile?.role === "restaurant" && (
          <Link
            href="/vagter/opret"
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + Opret ny vagt
          </Link>
        )}
      </div>

      <DisclaimerBanner variant="intermediary" />

      {/* Filtre */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-600">Bydel / område</label>
          <input
            type="text"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            placeholder="Fx København N, Aarhus"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Rolle</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="alle">Alle roller</option>
            {(Object.keys(SHIFT_ROLE_LABELS) as ShiftRoleCategory[]).map((key) => (
              <option key={key} value={key}>
                {SHIFT_ROLE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">Dato</label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={urgentOnly}
              onChange={(e) => setUrgentOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Kun akutte vagter
          </label>
        </div>
      </div>

      {/* Liste */}
      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Henter åbne vagter...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Ingen åbne vagter matcher dine filtre lige nu.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((shift) => (
            <Link
              key={shift.id}
              href={"/vagter/" + shift.id}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-400"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {SHIFT_ROLE_LABELS[shift.role_category]}
                  </span>
                  {shift.is_urgent && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                      Akut vagt
                    </span>
                  )}
                  <span className="text-xs text-slate-500">{shift.area}</span>
                </div>

                <h2 className="mt-2 text-lg font-semibold text-slate-900 group-hover:underline">
                  {shift.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Opslag fra{" "}
                  <span className="font-medium text-slate-800">
                    {shift.restaurant?.restaurant_name || shift.restaurant?.display_name || "Restaurant"}
                  </span>
                </p>

                <p className="mt-3 text-sm text-slate-700">
                  {formatDanishDate(shift.shift_date)} · {formatShortTime(shift.start_time)}–
                  {formatShortTime(shift.end_time)}
                </p>
                {shift.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{shift.description}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="font-medium text-slate-900">
                  {shift.informational_hourly_rate_ore
                    ? formatOreAsDkk(shift.informational_hourly_rate_ore) + " / time (vejledende)"
                    : "Sats aftales direkte"}
                </span>
                <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-900">
                  Se detaljer →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
