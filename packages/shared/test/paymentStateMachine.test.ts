import test from "node:test";
import assert from "node:assert/strict";
import { applyPaymentTransition, type PaymentStateSnapshot } from "../src/paymentStateMachine.js";

const initial: PaymentStateSnapshot = {
  status: "anmodet",
  previous_open_status: null,
  dispute_reason: null,
  dispute_resolved_by: [],
  restaurant_marked_paid_at: null,
  worker_confirmed_received_at: null,
  version: 1,
};

test("normalt betalingsflow: anmodet -> markeret_betalt -> bekraeftet_modtaget", () => {
  const r1 = applyPaymentTransition(initial, {
    action: "mark_paid",
    actorRole: "restaurant",
    nowIso: "2026-12-30T15:00:00.000Z",
  });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  assert.equal(r1.next.status, "markeret_betalt");
  assert.equal(r1.next.version, 2);

  const r2 = applyPaymentTransition(r1.next, {
    action: "confirm_received",
    actorRole: "medarbejder",
    nowIso: "2026-12-30T15:05:00.000Z",
  });
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.next.status, "bekraeftet_modtaget");
  assert.equal(r2.next.version, 3);
});

test("medarbejder kan ikke markere betaling som afsendt", () => {
  const res = applyPaymentTransition(initial, {
    action: "mark_paid",
    actorRole: "medarbejder",
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "KUN_RESTAURANT");
});

test("uenighed kræver årsag og begge parter for at blive lukket", () => {
  const d1 = applyPaymentTransition(initial, {
    action: "dispute",
    actorRole: "restaurant",
    reason: "forkert_beloeb",
  });
  assert.equal(d1.ok, true);
  if (!d1.ok) return;
  assert.equal(d1.next.status, "uenighed");
  assert.equal(d1.next.previous_open_status, "anmodet");

  const res1 = applyPaymentTransition(d1.next, {
    action: "resolve_dispute",
    actorRole: "restaurant",
  });
  assert.equal(res1.ok, true);
  if (!res1.ok) return;
  assert.equal(res1.next.status, "uenighed");
  assert.deepEqual(res1.next.dispute_resolved_by, ["restaurant"]);

  const res2 = applyPaymentTransition(res1.next, {
    action: "resolve_dispute",
    actorRole: "medarbejder",
  });
  assert.equal(res2.ok, true);
  if (!res2.ok) return;
  assert.equal(res2.next.status, "anmodet");
  assert.deepEqual(res2.next.dispute_resolved_by, []);
});
