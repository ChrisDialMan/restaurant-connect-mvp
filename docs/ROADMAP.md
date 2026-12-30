# Roadmap – Fase 2 og videre

1. **Expo Mobilapp (`apps/mobile`):**
   - Byg iOS/Android-app med `expo-router`, der genbruger `packages/shared` og `supabase/` direkte.
   - Tilføj **Sign in with Apple** (krav for App Store Guideline 4.8) og push-notifikationer (Expo Notifications) ved nye ansøgninger, matches og chatbeskeder.
2. **MitID-identitetsverifikation (tilvalg oven på kontoen):**
   - Kobles på det eksisterende bruger-UUID via `public.identity_verifications` (allerede oprettet i migrationen) gennem en dansk broker som Idura/Criipto (OIDC).
   - Ingen CPR-numre gemmes; brugeren får et "MitID-verificeret"-mærke.
3. **Selvbetjent kontosletning & GDPR-eksport:**
   - Edge Function til sikker sletning af brugerdata (`auth.admin.deleteUser`).
4. **Automatisk CVR-opslag & admin-godkendelse af restauranter:**
   - Opslag mod CVR-registret kombineret med enkel admin-side til at sætte `restaurant_status = 'godkendt'`.
5. **Eventuelt betalt Premium / restaurant-abonnement:**
   - Restauranter: Vipps MobilePay Recurring API på platformens eget MSN (til platformens egne gebyrer – aldrig løn).
   - Mobilapps: Apple IAP / Google Play Billing via RevenueCat.
