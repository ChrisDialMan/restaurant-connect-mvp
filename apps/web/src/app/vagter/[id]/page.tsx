"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  SHIFT_ROLE_LABELS,
  evaluateRewardLevel,
  formatOreAsDkk,
  type Application,
  type Profile,
  type Shift,
  type WorkerRewardStats,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatDanishDate, formatShortTime } from "@/lib/format";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { RewardBadge } from "@/components/RewardBadge";

type AppWithWorker = Application & {
  worker?: Pick<Profile, "id" | "display_name" | "city" | "bio" | "skills"> | null;
};

export default function VagtDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [shift, setShift] = useState<(Shift & { restaurant?: Profile | null }) | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [applications, setApplications] = useState<AppWithWorker[]>([]);
  const [statsByWorker, setStatsByWorker] = useState<Record<string, WorkerRewardStats>>({});
  const [myApp, setMyApp] = useState<Application | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: myProf }, { data: shiftRow }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("shifts")
        .select("*, restaurant:profiles!shifts_restaurant_id_fkey(*)")
        .eq("id", id)
        .single(),
    ]);

    if (myProf) setMe(myProf as Profile);
    if (shiftRow) setShift(shiftRow as Shift & { restaurant?: Profile | null });

    if (myProf?.role === "restaurant" && shiftRow?.restaurant_id === user.id) {
      const { data: apps } = await supabase
        .from("applications")
        .select("*, worker:profiles!applications_worker_id_fkey(id, display_name, city, bio, skills)")
        .eq("shift_id", id)
        .order("created_at", { ascending: true });
      const list = (apps as AppWithWorker[]) ?? [];
      setApplications(list);

      const workerIds = list.map((a) => a.worker_id);
      if (workerIds.length > 0) {
        const { data: statsRows } = await supabase
          .from("worker_reward_stats")
          .select("*")
          .in("worker_id", workerIds);
        const map: Record<string, WorkerRewardStats> = {};
        for (const r of (statsRows as WorkerRewardStats[]) ?? []) {
          map[r.worker_id] = r;
        }
        setStatsByWorker(map);
      }
    } else if (myProf?.role === "medarbejder") {
      const { data: existing } = await supabase
        .from("applications")
        .select("*")
        .eq("shift_id", id)
        .eq("worker_id", user.id)
        .maybeSingle();
      setMyApp((existing as Application) ?? null);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!me || !shift) return;
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { error: insErr } = await supabase.from("applications").insert({
      shift_id: shift.id,
      worker_id: me.id,
      message: message.trim(),
    });
    setBusy(false);
    if (insErr) setError("Kunne ikke sende ansøgning: " + insErr.message);
    else await load();
  }

  async function handleAccept(applicationId: string) {
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { data: matchId, error: rpcErr } = await supabase.rpc("accept_application", {
      p_application_id: applicationId,
    });
    setBusy(false);
    if (rpcErr) {
      setError("Kunne ikke acceptere ansøgning: " + rpcErr.message);
      return;
    }
    router.push("/match/" + matchId);
  }

  if (!shift) {
    return <p className="py-10 text-center text-sm text-slate-500">Henter vagt...</p>;
  }

  const isOwner = me?.id === shift.restaurant_id;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/vagter" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Tilbage til jobfeed
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {SHIFT_ROLE_LABELS[shift.role_category]}
          </span>
          {shift.is_urgent && (
            <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              Akut vagt
            </span>
          )}
          <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            Status: {shift.status}
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">{shift.title}</h1>
        <p className="text-sm text-slate-600">
          Opslag fra{" "}
          <span className="font-semibold text-slate-900">
            {shift.restaurant?.restaurant_name || shift.restaurant?.display_name}
          </span>{" "}
          · {shift.area}
          {shift.address_hint ? " (" + shift.address_hint + ")" : ""}
        </p>

        <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-xs text-slate-500">Dato</span>
            <span className="font-semibold">{formatDanishDate(shift.shift_date)}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Tidspunkt</span>
            <span className="font-semibold">
              {formatShortTime(shift.start_time)}–{formatShortTime(shift.end_time)}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Vejledende timeløn</span>
            <span className="font-semibold">
              {shift.informational_hourly_rate_ore
                ? formatOreAsDkk(shift.informational_hourly_rate_ore) + " / t"
                : "Aftales direkte"}
            </span>
          </div>
        </div>

        {shift.dress_code && (
          <p className="text-sm text-slate-700">
            <span className="font-semibold">Påklædning:</span> {shift.dress_code}
          </p>
        )}

        {shift.description && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {shift.description}
          </p>
        )}

        <DisclaimerBanner variant="agreement" />
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* Medarbejder: Ansøg */}
      {me?.role === "medarbejder" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-semibold text-slate-900">Ansøg om vagten</h2>
          {myApp ? (
            <div className="mt-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
              Du har allerede ansøgt denne vagt (status:{" "}
              <span className="font-semibold">{myApp.status}</span>).
              {myApp.status === "accepteret" && (
                <Link href="/match" className="ml-2 underline font-semibold">
                  Gå til dine matches →
                </Link>
              )}
            </div>
          ) : shift.status !== "aaben" ? (
            <p className="mt-2 text-sm text-slate-600">Denne vagt er ikke længere åben.</p>
          ) : (
            <form onSubmit={handleApply} className="mt-3 space-y-3">
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Skriv en kort besked til restauranten om din erfaring og tilgængelighed..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {busy ? "Sender..." : "Send ansøgning"}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Restaurant: Se ansøgere og opret match */}
      {isOwner && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Ansøgere ({applications.length})
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-600">Ingen ansøgere endnu.</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const st = statsByWorker[app.worker_id] ?? {
                  worker_id: app.worker_id,
                  completed_shifts: 0,
                  no_shows: 0,
                  no_shows_last_90d: 0,
                  distinct_restaurants: 0,
                  average_rating: 0,
                  rating_count: 0,
                  distinct_raters: 0,
                };
                const evalRes = evaluateRewardLevel(st);
                return (
                  <div
                    key={app.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {app.worker?.display_name ?? "Medarbejder"}
                        </span>
                        <RewardBadge levelId={evalRes.level.id} levelName={evalRes.level.name} />
                        {st.rating_count > 0 && (
                          <span className="text-xs text-slate-600">
                            ★ {st.average_rating.toFixed(1)} ({st.rating_count})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {app.worker?.city} · {st.completed_shifts} gennemførte vagter
                      </p>
                      {app.message && <p className="text-sm text-slate-700">{app.message}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      {shift.status === "aaben" && app.status === "afventer" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleAccept(app.id)}
                          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          Acceptér &amp; match
                        </button>
                      ) : (
                        <span className="rounded bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {app.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
