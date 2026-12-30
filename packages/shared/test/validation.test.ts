import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCvr,
  normalizeDanishPhone,
  validatePassword,
  onboardingSchema,
  createPaymentRequestSchema,
  formatOreAsDkk,
} from "../src/validation.js";

test("normalizeCvr accepterer 8 cifre og afviser ugyldige CVR-numre", () => {
  assert.equal(normalizeCvr("12345678"), "12345678");
  assert.equal(normalizeCvr("12 34 56 78"), "12345678");
  assert.equal(normalizeCvr("00000000"), null);
  assert.equal(normalizeCvr("1234567"), null);
  assert.equal(normalizeCvr("1234abcd"), null);
});

test("normalizeDanishPhone accepterer +45, 0045 og mellemrum", () => {
  assert.equal(normalizeDanishPhone("+45 12 34 56 78"), "12345678");
  assert.equal(normalizeDanishPhone("004512345678"), "12345678");
  assert.equal(normalizeDanishPhone("1234-5678"), "12345678");
  assert.equal(normalizeDanishPhone("+4612345678"), null);
  assert.equal(normalizeDanishPhone("1234"), null);
});

test("validatePassword håndhæver længde og kompleksitet", () => {
  assert.equal(validatePassword("Kort1A"), "Adgangskoden skal være på mindst 10 tegn.");
  assert.ok(validatePassword("kunsmåbogstaver1"));
  assert.ok(validatePassword("KUNSTOREBOGSTAVER1"));
  assert.ok(validatePassword("UdenTalBogstaver"));
  assert.equal(validatePassword("SikkerKode123"), null);
});

test("onboardingSchema kræver CVR for restaurant men ikke for medarbejder", () => {
  const worker = onboardingSchema.safeParse({
    role: "medarbejder",
    displayName: "Sofie Møller",
    city: "København N",
    acceptedTerms: true,
  });
  assert.equal(worker.success, true);

  const restMissingCvr = onboardingSchema.safeParse({
    role: "restaurant",
    displayName: "Mads Lind",
    restaurantName: "Bistro Nord",
    cvr: "123",
    city: "København N",
    acceptedTerms: true,
  });
  assert.equal(restMissingCvr.success, false);

  const restOk = onboardingSchema.safeParse({
    role: "restaurant",
    displayName: "Mads Lind",
    restaurantName: "Bistro Nord",
    cvr: "12345678",
    city: "København N",
    acceptedTerms: true,
  });
  assert.equal(restOk.success, true);
});

test("createPaymentRequestSchema kræver samtykke og gyldigt telefonnummer", () => {
  const bad = createPaymentRequestSchema.safeParse({
    amountDkk: 900,
    purpose: "freelancer_faktura",
    recipientPhone: "12345678",
    consentGiven: false,
  });
  assert.equal(bad.success, false);

  const ok = createPaymentRequestSchema.safeParse({
    amountDkk: 900,
    purpose: "freelancer_faktura",
    recipientPhone: "+45 12 34 56 78",
    consentGiven: true,
  });
  assert.equal(ok.success, true);
  assert.match(formatOreAsDkk(90000), /900/);
});
