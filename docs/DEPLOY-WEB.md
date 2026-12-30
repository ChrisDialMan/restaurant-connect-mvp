# Gratis deploy af webappen (Next.js) og begrænsninger

Webappen (`apps/web`) er en standard Next.js 15 App Router-app og kan deployes gratis – men **vælg platform efter om projektet er hobby/test eller kommercielt**.

## 1. Vercel Hobby Plan – KUN ikke-kommerciel brug!
- **Pris:** 0 USD/md. ([Vercel Hobby Plan](https://vercel.com/docs/plans/hobby))
- **Vigtig begrænsning:** Vercels [Terms of Service](https://vercel.com/legal/terms) og [Hobby-vilkår](https://vercel.com/docs/plans/hobby) tillader **udelukkende ikke-kommerciel, personlig brug** på Hobby-planen. Så snart I lancerer kommercielt (eller driver virksomhed på sitet), kræver Vercel en betalt **Pro-plan** (fra 20 USD/md. pr. bruger).
- **God til:** Lokal prototype, lukket demo til venner/investorer uden kommerciel drift.

## 2. Gratis alternativer til kommerciel drift
Hvis I vil lancere kommercielt uden hosting-udgift i starten:

| Platform | Gratis plan til kommerciel brug? | Bemærkning til Next.js |
| --- | --- | --- |
| **Cloudflare Pages / Workers** | Ja (Cloudflare tillader kommercielle projekter på Free-planen) | Understøtter Next.js via `@opennextjs/cloudflare` (OpenNext). Generøs båndbredde. |
| **Netlify Free** | Ja (tillader kommercielle projekter inden for gratis kvoter) | Førsteklasses Next.js App Router-understøttelse direkte fra GitHub (bemærk kredit-/båndbreddegrænser). |

## 3. Supabase Free Tier – vigtige begrænsninger
Ifølge [Supabase Pricing](https://supabase.com/pricing):
- **Pris:** 0 USD/md.
- **Grænser:**
  - **Pause efter 7 dages inaktivitet:** Gratis projekter sættes på pause efter 1 uge uden aktivitet (kan genstartes i dashboardet, men giver nedetid i drift).
  - **Højst 2 aktive projekter** på Free-planen.
  - **500 MB database**, **50.000 månedligt aktive brugere (MAU)**, **5 GB egress** + **5 GB cached egress**, **1 GB fil-storage**.
- **Anbefaling:** Brug Free-planen til MVP og pilot. Opgradér til **Supabase Pro** (fra 25 USD/md.) ved offentlig lancering for at undgå automatisk pause og få daglige backups.

## 4. Trin-for-trin deploy (eksempel med GitHub + Netlify eller Vercel)
1. Opret et gratis Supabase-projekt på [supabase.com](https://supabase.com) og kør migrationen i `supabase/migrations/202612300001_initial_schema.sql` (via `supabase db push` eller SQL Editor).
2. Tilføj produktions-URL'en under **Authentication → URL Configuration** i Supabase:
   - Site URL: `https://dit-domaene.dk`
   - Redirect URLs: `https://dit-domaene.dk/auth/callback`
3. Push projektet til GitHub og forbind repoet til din valgte hostingudbyder:
   - Root directory: `.` (monorepo)
   - Build command: `npm run build:web`
   - Output / Next.js app directory: `apps/web`
4. Tilføj miljøvariablerne:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
