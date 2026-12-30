"use client";

import { useCallback, useEffect, useState } from "react";
import { createRatingSchema, type Match, type Rating } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatTimestamp } from "@/lib/format";

interface Props {
  match: Match;
  myUserId: string;
  otherPartyId: string;
  otherPartyName: string;
}

export function RatingPanel({ match, myUserId, otherPartyId, otherPartyName }: Props) {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("ratings")
      .select("*")
      .eq("match_id", match.id)
      .order("created_at", { ascending: true });
    setRatings((data as Rating[]) ?? []);
  }, [match.id]);

  useEffect(() => {
    load();
  }, [load]);

  const myRating = ratings.find((r) => r.rater_id === myUserId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = createRatingSchema.safeParse({ stars, comment });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Ugyldig bedømmelse.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: insErr } = await supabase.from("ratings").insert({
      match_id: match.id,
      rater_id: myUserId,
      ratee_id: otherPartyId,
      stars: parsed.data.stars,
      comment: parsed.data.comment,
    });
    setBusy(false);
    if (insErr) setError("Kunne ikke gemme bedømmelse: " + insErr.message);
    else {
      setComment("");
      await load();
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Gensidig bedømmelse</h2>
        <p className="text-xs text-slate-500">
          Begge parter kan bedømme hinanden (1–5 stjerner) efter en gennemført vagt.
        </p>
      </div>

      {match.status !== "gennemfoert" ? (
        <p className="text-sm text-slate-600">
          Bedømmelse åbner, så snart vagten er markeret som gennemført.
        </p>
      ) : myRating ? (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          Tak for din bedømmelse til {otherPartyName}: {"★".repeat(myRating.stars)} ({myRating.stars}
          /5)
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <span className="block text-sm font-medium text-slate-700">
              Bedøm {otherPartyName}
            </span>
            <div className="mt-1.5 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  className={
                    "rounded-lg border px-3 py-1.5 text-sm font-semibold transition " +
                    (stars >= n
                      ? "border-amber-400 bg-amber-100 text-amber-900"
                      : "border-slate-200 bg-white text-slate-400")
                  }
                >
                  ★ {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Kommentar (valgfri)
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Fx mødte til tiden, godt samarbejde eller tydelig kommunikation."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {busy ? "Gemmer..." : "Send bedømmelse"}
          </button>
        </form>
      )}

      {ratings.length > 0 && (
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Afgivne bedømmelser på denne vagt</p>
          {ratings.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-amber-700">
                  {"★".repeat(r.stars)} ({r.stars}/5)
                </span>
                <span>{formatTimestamp(r.created_at)}</span>
              </div>
              {r.comment && <p className="mt-1 text-slate-700">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
