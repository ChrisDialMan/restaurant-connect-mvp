# App Store & Google Play – Guide til næste fase (`apps/mobile`)

Når Expo-mobilappen bygges i næste fase, er her de aktuelle gebyrer, gratis muligheder og krav for at komme i butikkerne.

## 1. Hvad er gratis – og hvad koster gebyr?

| Post | Pris | Kilde / note |
| --- | --- | --- |
| **Udvikling & test i Expo Go / simulator** | **0 kr.** | Gratis lokalt. |
| **Expo EAS Build (Free plan)** | **0 USD/md.** | Op til **15 Android- og 15 iOS-builds pr. måned** (lav-prioritet kø) og opdateringer til op til 1.000 MAU ([Expo Pricing](https://expo.dev/pricing)). |
| **Google Play Console** | **25 USD engangsgebyr** | Engangsbetaling ved oprettelse af udviklerkonto. Nye personlige konti kræver lukket test med testere før produktionsadgang. |
| **Apple Developer Program** | **99 USD / år** | Påkrævet for TestFlight og App Store ([developer.apple.com/programs](https://developer.apple.com/programs/)). |

## 2. Betalt Premium-abonnement i mobilapps (IAP-regler)
I MVP er det optjente **"Premium"-badge gratis** (opnås gennem bekræftede vagter), og `premium_entitlement` er kun et feature-flag uden betaling.
Hvis I senere vil sælge et **betalt digitalt abonnement** i iOS- eller Android-appen:
- **Apple App Store Guideline 3.1.1** og **Google Play Payments Policy** kræver som hovedregel In-App Purchase (Apple IAP / Google Play Billing) for digitale funktioner i appen (bemærk dog særlige EU/DMA-regler og web-salg, som skal vurderes juridisk ved lancering).
- **RevenueCat Free tier:** Gratis op til **2.500 USD i Monthly Tracked Revenue (MTR)**, derefter 1 % af MTR ([RevenueCat Pricing](https://www.revenuecat.com/pricing/)).

## 3. Vigtige review-krav før indsendelse
- **Guideline 4.8 (Sign in with Apple):** Fordi appen tilbyder **Google Sign-In**, kræver Apple på iOS også en privatlivsvenlig login-mulighed – i praksis **"Log ind med Apple"**.
- **Guideline 5.1.1(v) (Kontosletning):** Brugere, der kan oprette en konto i appen, **skal** også kunne slette kontoen indefra i appen ([Apple Account Deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/)).
- **Privatlivspolitik & Data Safety:** Offentlig dansk privatlivspolitik-URL, Apples *App Privacy Labels* og Google Plays *Data Safety Form*.
- **Demo-konto til review:** Vedlæg en forhåndsoprettet testkonto (e-mail + kode) til Apple og Google Review, så de kan teste jobfeed, chat og betalingsanmodning uden at skulle oprette CVR.
- **Testspor:** Brug **TestFlight** (iOS) og **Internal / Closed Testing** (Google Play) før offentlig udgivelse.
