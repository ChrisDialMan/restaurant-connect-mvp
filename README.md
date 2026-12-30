# VagtBro – MVP (Web-først)

En dansk matchmaking-platform, der forbinder restauranter, caféer og barer med tjenere, kokke, bartendere, opvaskere og afløsere.

> **Vigtigt om forretningsmodel og ansvar:**
> Platformen er **udelukkende mellemmand**. Den er **ikke** arbejdsgiver, **ikke** vikarbureau og modtager, opbevarer, overfører eller verificerer **aldrig** løn eller penge. Aftaler og betaling sker direkte mellem restauranten og medarbejderen.

Denne leverance er **Web-først MVP** (`apps/web` i Next.js + `packages/shared` + `supabase/`). Mobilappen i Expo (`apps/mobile`) ligger klar som pladsholder til næste fase.

## Indhold i MVP

- **Onboarding (Web):** Google Sign-In eller e-mail + adgangskode med e-mail-verifikation (link eller 6-cifret kode). **Ingen SMS/telefonverifikation.** Adgang er låst, indtil e-mailen er bekræftet. Rollevalg (`medarbejder` / `restaurant`), CVR-formatvalidering for restauranter og "Glemt adgangskode".
- **Jobfeed & Opret vagt:** Restauranter opretter vagtopslag; medarbejdere filtrerer åbne vagter på bydel/område, rolle, dato og akutte vagter.
- **Ansøg & Match:** Medarbejdere ansøger direkte; restauranten ser ansøgere med reward-badge og rating og opretter et match atomart via database-RPC (`accept_application`).
- **Live Chat pr. match:** Supabase Realtime på `public.messages`, kun synlig for de to parter via RLS.
- **"Anmod om betaling":** Medarbejderen opretter en anmodning med samtykke til deling af MobilePay-nummer. Restauranten får kopiknapper til beløb og nummer (intet udokumenteret deep link). Begge parter markerer selv betalt/modtaget eller uenighed med fuldt audit trail og tydelige disclaimers. Én fælles branding-konstant forberedt på navneskiftet til **Vipps 12. januar 2027**.
- **Gensidig rating:** 1–5 stjerner + kommentar begge veje efter gennemført vagt.
- **Reward-niveauer inkl. Premium:** De 6 UX-niveauer (*Ny, Aktiv, Solid, Erfaren, Premium, Top*) beregnet ud fra gennemførte vagter, rating, fremmøde og antal restauranter, samt et separat `premium_entitlement` feature-flag (uden betaling i MVP).

## Arkitektur

```mermaid
flowchart LR
  User[Bruger på mobil/desktop browser] --> Web[Next.js App Router<br/>apps/web]
  Web --> Shared[packages/shared<br/>Zod, typer, rewards, tilstandsmaskine]
  Web --> SupaAuth[Supabase Auth<br/>E-mail + Google OAuth]
  Web --> SupaDB[(Supabase PostgreSQL<br/>Stram RLS + Audit Trail)]
  Web <--> SupaRT[Supabase Realtime<br/>Live chat & betalingsstatus]
  SupaAuth --> Mailpit[Inbucket / Mailpit<br/>Gratis lokale mails]
```

## Mappestruktur

```text
restaurant-connect-mvp/
├── apps/
│   ├── web/              # Next.js 15 App Router (responsiv mobil + desktop)
│   └── mobile/           # Pladsholder til Expo-mobilappen (næste fase)
├── packages/
│   └── shared/           # Fælles typer, Zod-validering, rewards, betalingslogik + tests
├── supabase/
│   ├── config.toml       # Lokal Supabase CLI-opsætning (Auth, Inbucket, Realtime)
│   ├── migrations/       # SQL-skema, triggers, RPC og stram RLS
│   └── seed.sql          # Danske demo-restauranter, medarbejdere, vagter og match
└── docs/
    ├── DATAMODEL.md      # Tabeller, relationer og RLS
    ├── SIKKERHED.md      # GDPR, RLS, ingen CPR/kortdata, secrets
    ├── BETALING.md       # Anmod om betaling, disclaimers, Vipps 2027, § 4.4
    ├── DEPLOY-WEB.md     # Gratis deploy (Vercel Hobby-begrænsning, alternativer, Supabase Free)
    ├── APP-STORES.md     # App Store & Google Play krav til næste fase
    └── ROADMAP.md        # Fase 2: Expo-app, MitID, Premium-billing, push
```

## Kom i gang lokalt (0 kr.)

### Forudsætninger
1. **Node.js 20+** og npm
2. **Docker Desktop** (eller Colima/OrbStack)
3. **Supabase CLI** (`brew install supabase/tap/supabase` eller `npx supabase`)

### Trin-for-trin opsætning

```bash
# 1. Installér afhængigheder og byg fælles pakke
npm run setup

# 2. Start lokal Supabase (PostgreSQL, Auth, Realtime, Studio, Inbucket)
npm run db:start

# 3. Kør migrationer og indlæs danske demo-data
npm run db:reset
```

Kopiér outputtet fra `supabase start` (`API URL` og `anon key`) til `apps/web/.env.local`:

```bash
cp apps/web/.env.example apps/web/.env.local
```

Start derefter webappen:

```bash
npm run dev:web
```

Åbn `http://localhost:3000`. Alle lokale bekræftelsesmails lander gratis i Inbucket/Mailpit på `http://127.0.0.1:54324`.

### Opsætning af Google Sign-In (valgfrit lokalt, anbefalet i drift)
1. Opret et projekt i [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials → OAuth 2.0 Client ID (Web application)**.
2. Tilføj Authorized redirect URI:
   - Lokalt: `http://127.0.0.1:54321/auth/v1/callback`
   - Hosted Supabase: `https://<dit-projekt-ref>.supabase.co/auth/v1/callback`
3. Sæt `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` og `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` i dit shell-miljø (eller i Supabase Dashboard under **Authentication → Providers → Google**), og genstart `supabase start`.

### Demo-logins (efter `npm run db:reset`)

Adgangskode for alle demo-konti: `Demo123456!`

| E-mail | Rolle | Navn / Sted |
| --- | --- | --- |
| `bistro@demo.dk` | Restaurant | Bistro Nord (København N, CVR 12345678) |
| `havn@demo.dk` | Restaurant | Havnecaféen (Aarhus C, CVR 87654321) |
| `sofie@demo.dk` | Medarbejder | Sofie Møller (Tjener, gennemført demo-match) |
| `karim@demo.dk` | Medarbejder | Karim Haddad (Kok, `premium_entitlement = true`) |

## Scripts i roden

- `npm run setup` – installerer pakker og bygger `@rc/shared`
- `npm run db:start` / `npm run db:reset` – starter lokal Supabase og kører migration + seed
- `npm run dev:web` – starter Next.js lokalt på port 3000
- `npm run build:web` – bygger `@rc/shared` og produktions-build af `apps/web`
- `npm run typecheck` – kører TypeScript-tjek i hele monorepoet
- `npm run lint` – kører ESLint på `apps/web`
- `npm run test` – kører alle enhedstests i `packages/shared`
- `npm run check` – kører `typecheck`, `lint` og `test` samlet

## Hvad er testet – og hvad mangler?

- **Testet automatisk:** `npm run typecheck`, `npm run lint`, `npm run test` (validering, betalings-tilstandsmaskine, reward-niveauer) og produktions-build (`npm run build:web`).
- **Ikke kørt i byggemiljøet:** `supabase start` / `supabase db reset` (kræver Docker og Supabase CLI på din egen maskine) samt end-to-end Google OAuth-flow mod en rigtig Google Cloud OAuth-klient.
