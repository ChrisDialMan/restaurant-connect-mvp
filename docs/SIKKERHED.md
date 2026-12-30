# Sikkerhed & Compliance (GDPR og RLS)

## 1. Dataminimering (GDPR)
- **Ingen CPR-numre** – heller ikke når MitID tilføjes i fase 2 (da gemmes kun en hash af OIDC `sub` + sikkerhedsniveau).
- **Ingen kortdata, bankkonti eller lønsedler** – platformen håndterer aldrig penge.
- **Telefonnummer til betaling:** Medarbejderens MobilePay/Vipps-nummer gemmes kun pr. betalingsanmodning med udtrykkeligt samtykke (`recipient_consent_at` og `recipient_consent_version`) og vises udelukkende til den matchede restaurant via RLS.
- **Sletning af konto:** `profiles` har `on delete cascade` fra `auth.users`. Inden offentlig lancering bør der tilføjes en selvbetjeningsknap til kontosletning (krav i både GDPR og App Store Guideline 5.1.1(v)).

## 2. Stram Row Level Security (RLS)
Alle tabeller i `public` har RLS slået til:
- `messages`, `matches`, `payment_requests` og `payment_request_audit` er **kun** tilgængelige for de to parter i matchet (`worker_id = auth.uid() or restaurant_id = auth.uid()`).
- `payment_request_audit` er append-only (skrives kun via database-trigger).
- `profiles` beskytter server-styrede kolonner (`email_verified_at`, `premium_entitlement`, `restaurant_status`) med en `BEFORE UPDATE`-trigger, så en bruger ikke kan give sig selv Premium eller godkende sin egen restaurant fra browseren.

## 3. Hemmeligheder og nøgler
- Kun `NEXT_PUBLIC_SUPABASE_URL` og `NEXT_PUBLIC_SUPABASE_ANON_KEY` må ligge i frontend-koden.
- `SUPABASE_SERVICE_ROLE_KEY` og OAuth client secrets må **aldrig** eksponeres i klientkode eller committes til Git.

## 4. E-mail i produktion
- Supabases indbyggede e-mailudbyder er stærkt begrænset og kun til udvikling/test.
- Til produktion skal I koble en rigtig SMTP/e-mailudbyder på i Supabase Auth (fx **Resend** eller **Postmark**) med SPF, DKIM og DMARC på jeres domæne.
