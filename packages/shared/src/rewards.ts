import type { WorkerRewardStats } from "./types.js";

/**
 * Reward- og anerkendelsesstruktur afstemt med UX-designet (6 niveauer):
 * Ny -> Aktiv -> Solid -> Erfaren -> Premium -> Top
 *
 * VIGTIGT:
 * - "Premium"-badget opnås gennem bekræftede vagter (100+ vagter, rating >= 4,7,
 *   fremmøde >= 95 %, mindst 5 forskellige restauranter). Det kan IKKE købes.
 * - Platformen udbetaler ingen bonus eller penge.
 * - Eventuelt fremtidigt betalt Premium-abonnement styres separat via feature-flaget
 *   premium_entitlement på profilen (se docs/APP-STORES.md for IAP-regler).
 */
export type RewardLevelId = "ny" | "aktiv" | "solid" | "erfaren" | "premium" | "top";

export interface RewardLevelDefinition {
  id: RewardLevelId;
  name: string;
  minShifts: number;
  minRating: number;
  minAttendancePct: number;
  minRestaurants: number;
  extraRequirements: string;
  benefits: string[];
  visibilityBoost: number;
}

export const REWARD_LEVELS: readonly RewardLevelDefinition[] = [
  {
    id: "ny",
    name: "Ny",
    minShifts: 0,
    minRating: 0,
    minAttendancePct: 0,
    minRestaurants: 0,
    extraRequirements: "Bekræftet e-mail og udfyldt profil (MitID i fase 2).",
    benefits: ["Alle grundfunktioner gratis", "Reserveret plads blandt foreslåede kandidater"],
    visibilityBoost: 0,
  },
  {
    id: "aktiv",
    name: "Aktiv",
    minShifts: 5,
    minRating: 4.0,
    minAttendancePct: 85,
    minRestaurants: 1,
    extraRequirements: "Ingen yderligere krav.",
    benefits: ["Badge \"Aktiv\" på profilen"],
    visibilityBoost: 0,
  },
  {
    id: "solid",
    name: "Solid",
    minShifts: 15,
    minRating: 4.2,
    minAttendancePct: 88,
    minRestaurants: 2,
    extraRequirements: "Ingen yderligere krav.",
    benefits: ["Badge \"Solid\" på profilen", "Fremhæv 1 kompetence på profilen"],
    visibilityBoost: 1,
  },
  {
    id: "erfaren",
    name: "Erfaren",
    minShifts: 25,
    minRating: 4.4,
    minAttendancePct: 90,
    minRestaurants: 3,
    extraRequirements: "Ingen yderligere krav.",
    benefits: [
      "Badge \"Erfaren\" på profilen",
      "Fremhæv 2 kompetencer på profilen",
      "Lille visningsprioritet (+2)",
    ],
    visibilityBoost: 2,
  },
  {
    id: "premium",
    name: "Premium",
    minShifts: 100,
    minRating: 4.7,
    minAttendancePct: 95,
    minRestaurants: 5,
    extraRequirements: "Opnås udelukkende gennem bekræftede vagter – kan ikke købes.",
    benefits: [
      "Premium-badge (\"Premium – opnået gennem bekræftede vagter\")",
      "Fremhævet profil med op til 3 kompetencer",
      "Visningsprioritet (+4)",
      "Senere: begrænset tidlig adgang til akutte vagter og partnerfordele",
    ],
    visibilityBoost: 4,
  },
  {
    id: "top",
    name: "Top",
    minShifts: 200,
    minRating: 4.8,
    minAttendancePct: 98,
    minRestaurants: 10,
    extraRequirements:
      "Mindst 40 bedømmelser fra mindst 5 restauranter, 0 udeblivelser seneste 90 dage (samt kontrolleret kursusbevis når aktiveret).",
    benefits: [
      "Top-badge + Premium-krav opfyldt",
      "Fremhæv 4 kompetencer på profilen",
      "Maksimal visningsprioritet (+5)",
      "Tidlig adgang til akutte vagter og frivilligt brugerpanel",
    ],
    visibilityBoost: 5,
  },
] as const;

export interface RewardEvaluation {
  level: RewardLevelDefinition;
  nextLevel: RewardLevelDefinition | null;
  attendancePct: number;
  meetsPremiumCriteria: boolean;
  shiftProgressPct: number;
  missingForNext: string[];
}

export function calculateAttendancePct(completedShifts: number, noShows: number): number {
  const total = completedShifts + noShows;
  if (total <= 0) return 100;
  return Math.round((completedShifts / total) * 1000) / 10;
}

export function evaluateRewardLevel(stats: WorkerRewardStats): RewardEvaluation {
  const attendancePct = calculateAttendancePct(stats.completed_shifts, stats.no_shows);
  const hasRatings = stats.rating_count > 0;

  const meetsBase = (def: RewardLevelDefinition): boolean => {
    if (def.id === "ny") return true;
    if (stats.completed_shifts < def.minShifts) return false;
    if (!hasRatings || stats.average_rating < def.minRating) return false;
    if (attendancePct < def.minAttendancePct) return false;
    if (stats.distinct_restaurants < def.minRestaurants) return false;
    if (def.id === "top") {
      if (stats.rating_count < 40) return false;
      if (stats.distinct_raters < 5) return false;
      if (stats.no_shows_last_90d > 0) return false;
      if (stats.has_verified_certificate === false) return false;
    }
    return true;
  };

  let currentIdx = 0;
  for (let i = 1; i < REWARD_LEVELS.length; i++) {
    const candidate = REWARD_LEVELS[i];
    if (candidate && meetsBase(candidate)) {
      currentIdx = i;
    }
  }

  const level = REWARD_LEVELS[currentIdx]!;
  const nextLevel = REWARD_LEVELS[currentIdx + 1] ?? null;
  const premiumDef = REWARD_LEVELS.find((l) => l.id === "premium")!;
  const meetsPremiumCriteria = meetsBase(premiumDef);

  const missingForNext: string[] = [];
  let shiftProgressPct = 100;

  if (nextLevel) {
    shiftProgressPct = Math.min(
      100,
      Math.round((stats.completed_shifts / Math.max(1, nextLevel.minShifts)) * 100)
    );
    if (stats.completed_shifts < nextLevel.minShifts) {
      const diff = nextLevel.minShifts - stats.completed_shifts;
      missingForNext.push(diff + " flere gennemførte vagter");
    }
    if (!hasRatings || stats.average_rating < nextLevel.minRating) {
      missingForNext.push("gennemsnitlig rating på mindst " + nextLevel.minRating.toFixed(1));
    }
    if (attendancePct < nextLevel.minAttendancePct) {
      missingForNext.push("fremmøde på mindst " + nextLevel.minAttendancePct + " %");
    }
    if (stats.distinct_restaurants < nextLevel.minRestaurants) {
      const diff = nextLevel.minRestaurants - stats.distinct_restaurants;
      missingForNext.push(diff + " flere forskellige restauranter");
    }
    if (nextLevel.id === "top") {
      if (stats.rating_count < 40) {
        missingForNext.push((40 - stats.rating_count) + " flere bedømmelser");
      }
      if (stats.no_shows_last_90d > 0) {
        missingForNext.push("0 udeblivelser de seneste 90 dage");
      }
    }
  }

  return {
    level,
    nextLevel,
    attendancePct,
    meetsPremiumCriteria,
    shiftProgressPct,
    missingForNext,
  };
}
