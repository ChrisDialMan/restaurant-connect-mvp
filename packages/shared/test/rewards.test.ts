import test from "node:test";
import assert from "node:assert/strict";
import { evaluateRewardLevel, calculateAttendancePct } from "../src/rewards.js";

test("calculateAttendancePct håndterer 0 vagter og afrunding", () => {
  assert.equal(calculateAttendancePct(0, 0), 100);
  assert.equal(calculateAttendancePct(19, 1), 95);
  assert.equal(calculateAttendancePct(95, 5), 95);
});

test("ny medarbejder starter på Ny og får næste mål Aktiv", () => {
  const res = evaluateRewardLevel({
    worker_id: "w1",
    completed_shifts: 2,
    no_shows: 0,
    no_shows_last_90d: 0,
    distinct_restaurants: 1,
    average_rating: 5,
    rating_count: 1,
    distinct_raters: 1,
  });
  assert.equal(res.level.id, "ny");
  assert.equal(res.nextLevel?.id, "aktiv");
  assert.equal(res.meetsPremiumCriteria, false);
  assert.equal(res.shiftProgressPct, 40);
});

test("Solid (mellemniveau) og Erfaren rammes ved de korrekte tærskler", () => {
  const solid = evaluateRewardLevel({
    worker_id: "w2",
    completed_shifts: 15,
    no_shows: 1,
    no_shows_last_90d: 0,
    distinct_restaurants: 2,
    average_rating: 4.3,
    rating_count: 10,
    distinct_raters: 2,
  });
  assert.equal(solid.level.id, "solid");

  const erfaren = evaluateRewardLevel({
    worker_id: "w2",
    completed_shifts: 25,
    no_shows: 1,
    no_shows_last_90d: 0,
    distinct_restaurants: 3,
    average_rating: 4.5,
    rating_count: 15,
    distinct_raters: 3,
  });
  assert.equal(erfaren.level.id, "erfaren");
});

test("Premium kræver 100 vagter, rating >= 4,7, fremmøde >= 95 % og >= 5 restauranter", () => {
  const almostPremium = evaluateRewardLevel({
    worker_id: "w3",
    completed_shifts: 100,
    no_shows: 2,
    no_shows_last_90d: 0,
    distinct_restaurants: 4,
    average_rating: 4.8,
    rating_count: 50,
    distinct_raters: 4,
  });
  assert.equal(almostPremium.level.id, "erfaren");
  assert.equal(almostPremium.meetsPremiumCriteria, false);

  const premium = evaluateRewardLevel({
    worker_id: "w3",
    completed_shifts: 100,
    no_shows: 5,
    no_shows_last_90d: 1,
    distinct_restaurants: 5,
    average_rating: 4.7,
    rating_count: 20,
    distinct_raters: 5,
  });
  assert.equal(premium.level.id, "premium");
  assert.equal(premium.meetsPremiumCriteria, true);
});

test("Top kræver 200 vagter, 0 udeblivelser seneste 90 dage og mindst 40 bedømmelser", () => {
  const top = evaluateRewardLevel({
    worker_id: "w4",
    completed_shifts: 205,
    no_shows: 2,
    no_shows_last_90d: 0,
    distinct_restaurants: 10,
    average_rating: 4.85,
    rating_count: 42,
    distinct_raters: 6,
  });
  assert.equal(top.level.id, "top");
  assert.equal(top.nextLevel, null);
  assert.equal(top.meetsPremiumCriteria, true);
});
