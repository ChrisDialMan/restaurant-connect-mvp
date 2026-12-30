"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SHIFT_ROLE_LABELS, type Match, type Profile, type Shift } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatDanishDate, formatShortTime } from "@/lib/format";

type MatchRow = Match & {
  shift?: Shift | null;
  restaurant?: Pick<Profile, "id" | "display_name" | "restaurant_name"> | null;
  worker?: Pick<Profile, "id" | "display_name"> | null;
};

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("matches")
        .select(
          "*, shift:shifts(*), restaurant:profiles!matches_restaurant_id_fkey(id, display_name, restaurant_name), worker:profiles!matches_worker_id_fkey(id, display_name)"
        )
        .order("created_at", { ascending: false });
      if (active) {
        setMatches((data as MatchRow[]) ?? []);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Matches &amp; chat</h1>
        <p className="text-sm text-slate-600">
          Åbn et match for at chatte live, anmode om betaling eller give bedømmelse efter vagten.
        </p>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Henter matches...</p>
      ) : matches.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Du har ingen matches endnu.{" "}
          <Link href="/vagter" className="font-semibold text-slate-900 underline">
            Find en vagt i jobfeedet
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => (
            <Link
              key={m.id}
              href={"/match/" + m.id}
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-400 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      "rounded-md px-2 py-0.5 text-xs font-semibold " +
                      (m.status === "gennemfoert"
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-sky-100 text-sky-900")
                    }
                  >
                    {m.status === "gennemfoert" ? "Gennemført" : "Aktiv aftale"}
                  </span>
                  {m.shift && (
                    <span className="text-xs text-slate-500">
                      {SHIFT_ROLE_LABELS[m.shift.role_category]} · {m.shift.area}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-base font-semibold text-slate-900">
                  {m.shift?.title ?? "Vagt"}
                </h2>
                <p className="text-xs text-slate-600">
                  Aftale mellem{" "}
                  <span className="font-medium">
                    {m.restaurant?.restaurant_name || m.restaurant?.display_name}
                  </span>{" "}
                  og <span className="font-medium">{m.worker?.display_name}</span>
                </p>
                {m.shift && (
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDanishDate(m.shift.shift_date)} · {formatShortTime(m.shift.start_time)}–
                    {formatShortTime(m.shift.end_time)}
                  </p>
                )}
              </div>
              <span className="text-sm font-semibold text-slate-800">
                Åbn chat, betaling &amp; rating →
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
