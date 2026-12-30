# Datamodel (PostgreSQL / Supabase)

Platformen gemmer udelukkende data til matchmaking, kommunikation, parternes egne statusmarkeringer og bedømmelser. **Der findes ingen tabeller til løn, udbetalinger, bankkonti, kortdata eller CPR-numre.**

## Tabeller

| Tabel | Formål | Vigtige felter & begrænsninger |
| --- | --- | --- |
| `profiles` | Brugerprofiler for både medarbejdere og restauranter | Primærnøgle = `auth.users.id` (UUID). Aldrig e-mail eller telefon som nøgle. `cvr` (8 cifre) kun for restauranter. `email_verified_at`, `premium_entitlement` og `restaurant_status` beskyttes af server-trigger (`guard_profile_columns`). |
| `identity_verifications` | Klargjort til fase 2 (MitID via broker) | Gemmer kun `provider`, `issuer`, `subject_hash` og `loa` – **ingen CPR-numre**. |
| `shifts` | Vagtopslag oprettet af restauranter | `role_category`, `area`, `shift_date`, `start_time`, `end_time`, `informational_hourly_rate_ore` (kun oplysning), `is_urgent`, `status`. |
| `applications` | Medarbejderes ansøgninger til åbne vagter | Unik på `(shift_id, worker_id)`. |
| `matches` | Bekræftede aftaler mellem restaurant og medarbejder | Oprettes atomart via `accept_application(p_application_id)`. Status: `aktiv`, `gennemfoert`, `aflyst`, `udeblivelse`. |
| `messages` | Chat-beskeder pr. match | Aktiveret i `supabase_realtime`. Kun læsbar/skrivbar for de to parter i matchet. |
| `payment_requests` | "Anmod om betaling" – parternes egne markeringer | `informational_agreed_amount_ore` (kun oplysning), `recipient_phone` (8 cifre, kræver `recipient_consent_at` + `recipient_consent_version`), optimistisk låsning via `version`. |
| `payment_request_audit` | Append-only historik for betalingsanmodninger | Udfyldes automatisk af `payment_requests_audit_trigger`. Ingen klient kan opdatere eller slette rækker. |
| `ratings` | Gensidige bedømmelser (1–5 stjerner) | Unik på `(match_id, rater_id)`, `rater_id <> ratee_id`, kun efter gennemført vagt. |

## Visning (`worker_reward_stats`)

Visningen samler pr. medarbejder:
- `completed_shifts` og `no_shows` (samt `no_shows_last_90d`)
- `distinct_restaurants`
- `average_rating`, `rating_count` og `distinct_raters`

Disse tal fødes direkte ind i `evaluateRewardLevel()` i `packages/shared/src/rewards.ts`.
