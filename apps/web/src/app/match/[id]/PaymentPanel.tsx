"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CONSENT_VERSION,
  DISCLAIMERS,
  DISPUTE_REASON_LABELS,
  PAYMENT_BRAND,
  PAYMENT_STATUS_LABELS,
  applyPaymentTransition,
  createPaymentRequestSchema,
  formatDanishPhone,
  formatOreAsDkk,
  normalizeDanishPhone,
  type DisputeReason,
  type Match,
  type PaymentPurpose,
  type PaymentRequest,
  type PaymentRequestAudit,
  type UserRole,
} from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatTimestamp } from "@/lib/format";
import { CopyButton } from "@/components/CopyButton";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

interface Props {
  match: Match;
  myRole: UserRole;
  myUserId: string;
}

export function PaymentPanel({ match, myRole, myUserId }: Props) {
  const [req, setReq] = useState<PaymentRequest | null>(null);
  const [audit, setAudit] = useState<PaymentRequestAudit[]>([]);
  const [amountDkk, setAmountDkk] = useState("900");
  const [purpose, setPurpose] = useState<PaymentPurpose>("freelancer_faktura");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [disputeReason, setDisputeReason] = useState<DisputeReason>("forkert_beloeb");
  const [showDispute, setShowDispute] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("payment_requests")
      .select("*")
      .eq("match_id", match.id)
      .maybeSingle();

    const row = (data as PaymentRequest) ?? null;
    setReq(row);
    if (row) {
      const { data: auditRows } = await supabase
        .from("payment_request_audit")
        .select("*")
        .eq("request_id", row.id)
        .order("created_at", { ascending: true });
      setAudit((auditRows as PaymentRequestAudit[]) ?? []);
    }
  }, [match.id]);

  useEffect(() => {
    load();
    const supabase = createClient();
    const channel = supabase
      .channel("match-payment-" + match.id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payment_requests",
          filter: "match_id=eq." + match.id,
        },
        () => {
          load();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load, match.id]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amountDkk.replace(",", "."));
    const parsed = createPaymentRequestSchema.safeParse({
      amountDkk: parsedAmount,
      purpose,
      recipientPhone: phone,
      note,
      consentGiven: consent,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Tjek dine indtastninger.");
      return;
    }
    const cleanPhone = normalizeDanishPhone(parsed.data.recipientPhone);
    if (!cleanPhone) {
      setError("Ugyldigt dansk telefonnummer.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const { error: insErr } = await supabase.from("payment_requests").insert({
      match_id: match.id,
      worker_id: myUserId,
      restaurant_id: match.restaurant_id,
      informational_agreed_amount_ore: Math.round(parsed.data.amountDkk * 100),
      currency: "DKK",
      purpose: parsed.data.purpose,
      note: parsed.data.note,
      recipient_phone: cleanPhone,
      recipient_consent_at: new Date().toISOString(),
      recipient_consent_version: CONSENT_VERSION,
    });
    setBusy(false);

    if (insErr) setError("Kunne ikke oprette anmodning: " + insErr.message);
    else await load();
  }

  async function runAction(action: "mark_paid" | "confirm_received" | "dispute" | "resolve_dispute") {
    if (!req) return;
    setError(null);
    const result = applyPaymentTransition(
      {
        status: req.status,
        previous_open_status: req.previous_open_status,
        dispute_reason: req.dispute_reason,
        dispute_resolved_by: req.dispute_resolved_by ?? [],
        restaurant_marked_paid_at: req.restaurant_marked_paid_at,
        worker_confirmed_received_at: req.worker_confirmed_received_at,
        version: req.version,
      },
      {
        action,
        actorRole: myRole,
        reason: action === "dispute" ? disputeReason : undefined,
      }
    );

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const { error: updErr } = await supabase
      .from("payment_requests")
      .update({
        status: result.next.status,
        previous_open_status: result.next.previous_open_status,
        dispute_reason: result.next.dispute_reason,
        dispute_resolved_by: result.next.dispute_resolved_by,
        restaurant_marked_paid_at: result.next.restaurant_marked_paid_at,
        worker_confirmed_received_at: result.next.worker_confirmed_received_at,
        version: result.next.version,
      })
      .eq("id", req.id)
      .eq("version", req.version);
    setBusy(false);

    if (updErr) setError("Kunne ikke opdatere status: " + updErr.message);
    else {
      setShowDispute(false);
      await load();
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Anmod om betaling ({PAYMENT_BRAND.name})
        </h2>
        <p className="text-xs text-slate-500">
          {PAYMENT_BRAND.displayLabel} · Direkte mellem jer uden om platformen.
        </p>
      </div>

      <DisclaimerBanner variant="payment" />
      <DisclaimerBanner variant="mobilepay" />

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {match.status !== "gennemfoert" ? (
        <p className="text-sm text-slate-600">
          Markér først vagten som gennemført ovenfor for at kunne oprette en betalingsanmodning.
        </p>
      ) : !req ? (
        myRole === "medarbejder" ? (
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Aftalt beløb i kr. (kun oplysning)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  value={amountDkk}
                  onChange={(e) => setAmountDkk(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Dit {PAYMENT_BRAND.name}-nummer (8 cifre)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="12 34 56 78"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Formål</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as PaymentPurpose)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="freelancer_faktura">Aftalt afregning / freelancer</option>
                <option value="aftalt_udlaeg">Aftalt udlæg</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Note (valgfri, fx timer og sats)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Fx 5 timer × 180 kr."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>{DISCLAIMERS.mobilePayConsentLabel}</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {busy ? "Opretter..." : "Send betalingsanmodning"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-slate-600">
            Medarbejderen har endnu ikke sendt en betalingsanmodning for denne vagt.
          </p>
        )
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Status (parternes egne markeringer)
              </span>
              <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                {PAYMENT_STATUS_LABELS[req.status]}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <span className="block text-xs text-slate-500">Aftalt beløb (oplysning)</span>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-lg font-bold text-slate-900">
                    {formatOreAsDkk(req.informational_agreed_amount_ore)}
                  </span>
                  <CopyButton
                    value={(req.informational_agreed_amount_ore / 100).toFixed(2).replace(".", ",")}
                    label="Kopiér beløb"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <span className="block text-xs text-slate-500">
                  Modtagers {PAYMENT_BRAND.name}-nummer
                </span>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-lg font-bold text-slate-900">
                    {formatDanishPhone(req.recipient_phone)}
                  </span>
                  <CopyButton value={req.recipient_phone} label="Kopiér nummer" />
                </div>
              </div>
            </div>

            {req.note && (
              <p className="text-xs text-slate-600">
                <span className="font-semibold">Note:</span> {req.note}
              </p>
            )}

            <p className="text-[11px] text-slate-500">
              Sådan betaler du: Kopiér nummer og beløb ovenfor, åbn {PAYMENT_BRAND.name} (eller din
              netbank) på din telefon, gennemfør overførslen direkte, og markér derefter betalingen
              herunder. Der findes intet officielt link, der forudfylder private overførsler.
            </p>
          </div>

          {/* Handlingsknapper efter rolle og status */}
          <div className="flex flex-wrap gap-2">
            {myRole === "restaurant" && req.status === "anmodet" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("mark_paid")}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Jeg har overført beløbet
              </button>
            )}

            {myRole === "medarbejder" &&
              (req.status === "anmodet" || req.status === "markeret_betalt") && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("confirm_received")}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Jeg har modtaget pengene
                </button>
              )}

            {req.status !== "bekraeftet_modtaget" && req.status !== "uenighed" && (
              <button
                type="button"
                onClick={() => setShowDispute((v) => !v)}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
              >
                Markér uenighed
              </button>
            )}

            {req.status === "uenighed" && (
              <div className="w-full rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 space-y-2">
                <p>
                  <span className="font-semibold">Uenighed:</span>{" "}
                  {req.dispute_reason ? DISPUTE_REASON_LABELS[req.dispute_reason] : "Ikke angivet"}.
                  Begge parter skal markere uenigheden som løst for at genoptage.
                </p>
                <p className="text-xs">
                  Markeret løst af:{" "}
                  {req.dispute_resolved_by.length > 0 ? req.dispute_resolved_by.join(", ") : "Ingen endnu"}
                </p>
                {!req.dispute_resolved_by.includes(myRole) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction("resolve_dispute")}
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Markér uenighed som løst
                  </button>
                )}
              </div>
            )}
          </div>

          {showDispute && req.status !== "uenighed" && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value as DisputeReason)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              >
                {(Object.keys(DISPUTE_REASON_LABELS) as DisputeReason[]).map((k) => (
                  <option key={k} value={k}>
                    {DISPUTE_REASON_LABELS[k]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("dispute")}
                className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Bekræft uenighed
              </button>
            </div>
          )}

          {/* Audit trail */}
          {audit.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-700">Statushistorik (audit trail)</p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-500">
                {audit.map((ev) => (
                  <li key={ev.id}>
                    {formatTimestamp(ev.created_at)} · {ev.actor_role}: {ev.event} →{" "}
                    <span className="font-medium text-slate-700">{ev.to_status}</span>
                    {ev.reason ? " (" + ev.reason + ")" : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
