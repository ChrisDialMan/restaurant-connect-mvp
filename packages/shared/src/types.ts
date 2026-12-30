export type UserRole = "medarbejder" | "restaurant";
export type RestaurantStatus = "ikke_relevant" | "afventer" | "godkendt" | "afvist";

export type ShiftRoleCategory =
  | "tjener"
  | "kok"
  | "bartender"
  | "opvasker"
  | "koekkenassistent"
  | "runner"
  | "andet";

export const SHIFT_ROLE_LABELS: Record<ShiftRoleCategory, string> = {
  tjener: "Tjener",
  kok: "Kok",
  bartender: "Bartender",
  opvasker: "Opvasker",
  koekkenassistent: "Køkkenassistent",
  runner: "Runner",
  andet: "Andet",
};

export type ShiftStatus = "aaben" | "matchet" | "gennemfoert" | "aflyst";
export type ApplicationStatus = "afventer" | "accepteret" | "afvist" | "trukket_tilbage";
export type MatchStatus = "aktiv" | "gennemfoert" | "aflyst" | "udeblivelse";

export type PaymentRequestStatus =
  | "anmodet"
  | "markeret_betalt"
  | "bekraeftet_modtaget"
  | "uenighed";

export type OpenPaymentRequestStatus = Exclude<PaymentRequestStatus, "uenighed">;
export type PaymentPurpose = "freelancer_faktura" | "aftalt_udlaeg";
export type DisputeReason = "forkert_beloeb" | "ikke_modtaget" | "forkert_modtager" | "andet";
export type PaymentAction = "mark_paid" | "confirm_received" | "dispute" | "resolve_dispute";

export const PAYMENT_STATUS_LABELS: Record<PaymentRequestStatus, string> = {
  anmodet: "Afventer betaling",
  markeret_betalt: "Markeret som betalt af restaurant",
  bekraeftet_modtaget: "Bekræftet modtaget af medarbejder",
  uenighed: "Uenighed markeret",
};

export const DISPUTE_REASON_LABELS: Record<DisputeReason, string> = {
  forkert_beloeb: "Forkert beløb",
  ikke_modtaget: "Betaling ikke modtaget",
  forkert_modtager: "Forkert modtager/nummer",
  andet: "Andet",
};

export interface Profile {
  id: string;
  role: UserRole | null;
  display_name: string;
  email_verified_at: string | null;
  cvr: string | null;
  restaurant_name: string | null;
  restaurant_status: RestaurantStatus;
  city: string;
  bio: string;
  skills: string[];
  contact_phone: string | null;
  premium_entitlement: boolean;
  terms_version: string | null;
  terms_accepted_at: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Shift {
  id: string;
  restaurant_id: string;
  title: string;
  role_category: ShiftRoleCategory;
  area: string;
  address_hint: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  informational_hourly_rate_ore: number | null;
  is_urgent: boolean;
  description: string;
  dress_code: string;
  status: ShiftStatus;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  shift_id: string;
  worker_id: string;
  message: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  shift_id: string;
  application_id: string | null;
  restaurant_id: string;
  worker_id: string;
  status: MatchStatus;
  agreement_acknowledged_by_restaurant: boolean;
  agreement_acknowledged_by_worker: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface PaymentRequest {
  id: string;
  match_id: string;
  worker_id: string;
  restaurant_id: string;
  informational_agreed_amount_ore: number;
  currency: "DKK";
  purpose: PaymentPurpose;
  note: string;
  recipient_phone: string;
  recipient_consent_at: string;
  recipient_consent_version: string;
  status: PaymentRequestStatus;
  previous_open_status: OpenPaymentRequestStatus | null;
  dispute_reason: DisputeReason | null;
  dispute_resolved_by: UserRole[];
  restaurant_marked_paid_at: string | null;
  worker_confirmed_received_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequestAudit {
  id: string;
  request_id: string;
  actor_id: string;
  actor_role: UserRole;
  event: string;
  from_status: string | null;
  to_status: string;
  reason: string | null;
  created_at: string;
}

export interface Rating {
  id: string;
  match_id: string;
  rater_id: string;
  ratee_id: string;
  stars: number;
  comment: string;
  created_at: string;
}

export interface WorkerRewardStats {
  worker_id: string;
  completed_shifts: number;
  no_shows: number;
  no_shows_last_90d: number;
  distinct_restaurants: number;
  average_rating: number;
  rating_count: number;
  distinct_raters: number;
  has_verified_certificate?: boolean;
}
