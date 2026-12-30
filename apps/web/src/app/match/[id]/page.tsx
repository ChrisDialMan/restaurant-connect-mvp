"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Match, Profile, Shift } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatDanishDate, formatShortTime } from "@/lib/format";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { ChatPanel } from "./ChatPanel";
import { PaymentPanel } from "./PaymentPanel";
import { RatingPanel } from "./RatingPanel";

type MatchDetail = Match & {
  shift?: Shift | null;
  restaurant?: Profile | null;
  worker?: Profile | null;
};

export default function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: myProf }, { data: mRow }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("matches")
        .select(
          "*, shift:shifts(*), restaurant:profiles!matches_restaurant_id_fkey(*), worker:profiles!matches_worker_id_fkey(*)"
        )
        .eq("id", id)
        .single(),
    ]);

    if (myProf) setMe(myProf as Profile);
    if (mRow) setMatch(mRow as MatchDetail);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function markCompleted() {
    if (!match) return;
    setBusy(true);
    const supabase = createClient();
    const now = new Date().toISOString();
    await supabase
      .from("matches")
      .update({ status: "gennemfoert", completed_at: now })
      .eq("id", match.id);
    if (match.shift_id && me?.id === match.restaurant_id) {
      await supabase.from("shifts").update({ status: "gennemfoert" }).eq("id", match.shift_id);
    }
    setBusy(false);
    await load();
  }

  if (!match || !me || !me.role) {
    return <p className="py-10 text-center text-sm text-slate-500">Henter match...</p>;
  }

  const isRestaurant = me.id === match.restaurant_id;
  const otherPartyId = isRestaurant ? match.worker_id : match.restaurant_id;
  const otherPartyName = isRestaurant
    ? match.worker?.display_name ?? "Medarbejder"
    : match.restaurant?.restaurant_name || match.restaurant?.display_name || "Restaurant";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/match" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Tilbage til matches
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span
              className={
                "inline-block rounded-md px-2.5 py-0.5 text-xs font-semibold " +
                (match.status === "gennemfoert"
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-sky-100 text-sky-900")
              }
            >
              {match.status === "gennemfoert" ? "Vagt gennemført" : "Aktiv aftale"}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {match.shift?.title ?? "Vagt"}
            </h1>
            <p className="text-sm text-slate-600">
              Aftale mellem{" "}
              <span className="font-semibold">
                {match.restaurant?.restaurant_name || match.restaurant?.display_name}
              </span>{" "}
              og <span className="font-semibold">{match.worker?.display_name}</span>
            </p>
            {match.shift && (
              <p className="mt-1 text-xs text-slate-500">
                {formatDanishDate(match.shift.shift_date)} ·{" "}
                {formatShortTime(match.shift.start_time)}–{formatShortTime(match.shift.end_time)} ·{" "}
                {match.shift.area}
              </p>
            )}
          </div>

          {match.status === "aktiv" && (
            <button
              type="button"
              disabled={busy}
              onClick={markCompleted}
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busy ? "Opdaterer..." : "Markér vagt som gennemført"}
            </button>
          )}
        </div>

        <DisclaimerBanner variant="agreement" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChatPanel matchId={match.id} myUserId={me.id} otherPartyName={otherPartyName} />
        <div className="space-y-6">
          <PaymentPanel match={match} myRole={me.role} myUserId={me.id} />
          <RatingPanel
            match={match}
            myUserId={me.id}
            otherPartyId={otherPartyId}
            otherPartyName={otherPartyName}
          />
        </div>
      </div>
    </div>
  );
}
