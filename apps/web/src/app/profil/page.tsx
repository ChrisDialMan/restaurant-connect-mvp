"use client";

import { useEffect, useState } from "react";
import {
  REWARD_LEVELS,
  evaluateRewardLevel,
  type Profile,
  type WorkerRewardStats,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { RewardBadge } from "@/components/RewardBadge";

export default function ProfilPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<WorkerRewardStats | null>(null);
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (active && prof) {
        const p = prof as Profile;
        setProfile(p);
        setCity(p.city);
        setBio(p.bio);
        setSkillsInput((p.skills ?? []).join(", "));

        if (p.role === "medarbejder") {
          const { data: st } = await supabase
            .from("worker_reward_stats")
            .select("*")
            .eq("worker_id", user.id)
            .maybeSingle();
          if (active) {
            setStats(
              (st as WorkerRewardStats) ?? {
                worker_id: user.id,
                completed_shifts: 0,
                no_shows: 0,
                no_shows_last_90d: 0,
                distinct_restaurants: 0,
                average_rating: 0,
                rating_count: 0,
                distinct_raters: 0,
              }
            );
          }
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaved(false);
    const supabase = createClient();
    const skills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    await supabase
      .from("profiles")
      .update({ city: city.trim(), bio: bio.trim(), skills })
      .eq("id", profile.id);
    setSaved(true);
  }

  if (!profile) {
    return <p className="py-10 text-center text-sm text-slate-500">Henter profil...</p>;
  }

  const rewardEval = stats ? evaluateRewardLevel(stats) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {profile.restaurant_name || profile.display_name}
            </h1>
            <p className="text-sm text-slate-600">
              Rolle: <span className="font-medium capitalize">{profile.role ?? "Ikke valgt"}</span>
              {profile.cvr ? " · CVR " + profile.cvr + " (" + profile.restaurant_status + ")" : ""}
            </p>
          </div>
          {rewardEval && (
            <RewardBadge
              levelId={rewardEval.level.id}
              levelName={rewardEval.level.name}
              showPremiumSubtext
            />
          )}
        </div>

        {/* Premium feature-flag (entitlement) – ingen betaling i MVP */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            Premium feature-flag (entitlement):{" "}
            <span className={profile.premium_entitlement ? "text-emerald-700" : "text-slate-600"}>
              {profile.premium_entitlement ? "Aktiveret" : "Standard (gratis MVP)"}
            </span>
          </p>
          <p className="mt-1">
            I MVP er der ingen betaling i appen. Dette flag er klargjort til fremtidige betalte
            funktioner (hvor mobilapps generelt kræver Apple IAP / Google Play Billing, fx via
            RevenueCat). Bemærk at det optjente &quot;Premium&quot;-badge herunder er gratis og
            opnås gennem bekræftede vagter.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-3 pt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">By / område</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Kompetencer (kommasepareret)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="A la carte, Cocktails, Hygiejnebevis"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Om dig / stedet</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Gem ændringer
            </button>
            {saved && <span className="text-xs font-medium text-emerald-700">Profil gemt!</span>}
          </div>
        </form>
      </div>

      {/* Reward-niveauer (6 UX-niveauer inkl. Solid og Premium) */}
      {rewardEval && stats && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Min anerkendelse &amp; niveauer</h2>
            <p className="text-sm text-slate-600">
              Anerkendelse gives som badges og synlighed – aldrig penge eller bonus fra platformen.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="block text-xs text-slate-500">Gennemførte vagter</span>
              <span className="text-xl font-bold text-slate-900">{stats.completed_shifts}</span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="block text-xs text-slate-500">Gennemsnitlig rating</span>
              <span className="text-xl font-bold text-slate-900">
                {stats.rating_count > 0 ? stats.average_rating.toFixed(1) + " ★" : "Ingen endnu"}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="block text-xs text-slate-500">Fremmøde</span>
              <span className="text-xl font-bold text-slate-900">{rewardEval.attendancePct} %</span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="block text-xs text-slate-500">Forskellige restauranter</span>
              <span className="text-xl font-bold text-slate-900">{stats.distinct_restaurants}</span>
            </div>
          </div>

          {rewardEval.nextLevel && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800">
                  Næste niveau: {rewardEval.nextLevel.name}
                </span>
                <span className="text-xs text-slate-500">{rewardEval.shiftProgressPct} % af vagtkrav</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-900"
                  style={{ width: rewardEval.shiftProgressPct + "%" }}
                />
              </div>
              {rewardEval.missingForNext.length > 0 && (
                <p className="text-xs text-slate-600">
                  Mangler: {rewardEval.missingForNext.join(" · ")}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {REWARD_LEVELS.map((lvl) => {
              const isCurrent = lvl.id === rewardEval.level.id;
              return (
                <div
                  key={lvl.id}
                  className={
                    "rounded-xl border p-4 text-xs space-y-1.5 " +
                    (isCurrent ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white")
                  }
                >
                  <div className="flex items-center justify-between">
                    <RewardBadge levelId={lvl.id} levelName={lvl.name} />
                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-slate-900">Dit niveau</span>
                    )}
                  </div>
                  <p className="text-slate-600">
                    Krav: {lvl.minShifts} vagter
                    {lvl.minRating > 0 ? " · ★ ≥ " + lvl.minRating.toFixed(1) : ""}
                    {lvl.minAttendancePct > 0 ? " · ≥ " + lvl.minAttendancePct + " % fremmøde" : ""}
                    {lvl.minRestaurants > 0 ? " · ≥ " + lvl.minRestaurants + " steder" : ""}
                  </p>
                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                    {lvl.benefits.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
