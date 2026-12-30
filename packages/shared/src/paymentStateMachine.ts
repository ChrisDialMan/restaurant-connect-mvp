import type {
  DisputeReason,
  OpenPaymentRequestStatus,
  PaymentAction,
  PaymentRequestStatus,
  UserRole,
} from "./types.js";

/**
 * Tilstandsmaskine for "Anmod om betaling" (portet fra anmod-om-betaling).
 *
 * Platformen er KUN mellemmand: denne logik håndterer ingen penge og
 * verificerer ingen betalinger – den holder udelukkende styr på parternes
 * egne statusmarkeringer.
 */
export interface PaymentStateSnapshot {
  status: PaymentRequestStatus;
  previous_open_status: OpenPaymentRequestStatus | null;
  dispute_reason: DisputeReason | null;
  dispute_resolved_by: UserRole[];
  restaurant_marked_paid_at: string | null;
  worker_confirmed_received_at: string | null;
  version: number;
}

export interface TransitionInput {
  action: PaymentAction;
  actorRole: UserRole;
  reason?: DisputeReason;
  nowIso?: string;
}

export interface TransitionResult {
  ok: true;
  next: PaymentStateSnapshot;
}

export interface TransitionError {
  ok: false;
  code: string;
  message: string;
}

export function applyPaymentTransition(
  current: PaymentStateSnapshot,
  input: TransitionInput
): TransitionResult | TransitionError {
  const now = input.nowIso ?? new Date().toISOString();

  if (input.action === "mark_paid") {
    if (input.actorRole !== "restaurant") {
      return {
        ok: false,
        code: "KUN_RESTAURANT",
        message: "Kun restauranten kan markere betalingen som afsendt.",
      };
    }
    if (current.status !== "anmodet") {
      return {
        ok: false,
        code: "UGYLDIG_OVERGANG",
        message: "Betalingen kan kun markeres som betalt fra status Afventer betaling.",
      };
    }
    return {
      ok: true,
      next: {
        ...current,
        status: "markeret_betalt",
        restaurant_marked_paid_at: now,
        version: current.version + 1,
      },
    };
  }

  if (input.action === "confirm_received") {
    if (input.actorRole !== "medarbejder") {
      return {
        ok: false,
        code: "KUN_MEDARBEJDER",
        message: "Kun medarbejderen kan bekræfte, at betalingen er modtaget.",
      };
    }
    if (current.status !== "anmodet" && current.status !== "markeret_betalt") {
      return {
        ok: false,
        code: "UGYLDIG_OVERGANG",
        message: "Betalingen kan ikke bekræftes modtaget i den nuværende status.",
      };
    }
    return {
      ok: true,
      next: {
        ...current,
        status: "bekraeftet_modtaget",
        worker_confirmed_received_at: now,
        version: current.version + 1,
      },
    };
  }

  if (input.action === "dispute") {
    if (current.status === "uenighed") {
      return {
        ok: false,
        code: "ALLEREDE_UENIGHED",
        message: "Der er allerede markeret en uenighed på denne anmodning.",
      };
    }
    if (current.status === "bekraeftet_modtaget") {
      return {
        ok: false,
        code: "ALLEREDE_AFSLUTTET",
        message: "En bekræftet betaling kan ikke markeres som uenighed.",
      };
    }
    if (!input.reason) {
      return {
        ok: false,
        code: "MANGLER_AARSAG",
        message: "Vælg en årsag til uenigheden.",
      };
    }
    return {
      ok: true,
      next: {
        ...current,
        status: "uenighed",
        previous_open_status: current.status,
        dispute_reason: input.reason,
        dispute_resolved_by: [],
        version: current.version + 1,
      },
    };
  }

  if (current.status !== "uenighed") {
    return {
      ok: false,
      code: "IKKE_I_UENIGHED",
      message: "Der er ingen aktiv uenighed at lukke.",
    };
  }
  const resolvedSet = new Set<UserRole>(current.dispute_resolved_by);
  resolvedSet.add(input.actorRole);
  const resolvedList = Array.from(resolvedSet);
  const bothResolved = resolvedSet.has("medarbejder") && resolvedSet.has("restaurant");

  return {
    ok: true,
    next: {
      ...current,
      status: bothResolved ? (current.previous_open_status ?? "anmodet") : "uenighed",
      previous_open_status: bothResolved ? null : current.previous_open_status,
      dispute_reason: bothResolved ? null : current.dispute_reason,
      dispute_resolved_by: bothResolved ? [] : resolvedList,
      version: current.version + 1,
    },
  };
}
