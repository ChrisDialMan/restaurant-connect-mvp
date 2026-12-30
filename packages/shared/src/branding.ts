/**
 * Én samlet branding-konstant for betalingsappen.
 * MobilePay skifter navn til Vipps den 12. januar 2027 (mobilepay.dk/news/mobilepay-bliver-til-vipps).
 * Når datoen nås, ændres kun konstanterne her – resten af appen opdateres automatisk.
 */
export const PAYMENT_BRAND = {
  /** Aktuelt navn før 12. januar 2027. Skift til "Vipps" pr. 12. januar 2027. */
  name: "MobilePay",
  /** Dato for officielt navneskift i Danmark. */
  renameDateIso: "2027-01-12",
  /** Fremtidigt navn efter navneskiftet. */
  futureName: "Vipps",
  /** Fuld etiket til brugerfladen i overgangsperioden. */
  displayLabel: "MobilePay (bliver til Vipps 12. jan. 2027)",
  /**
   * VIGTIGT: Der findes INTET officielt dokumenteret deep link, der forudfylder
   * beløb og modtager ved en privat overførsel. Brug derfor altid kopiknapper
   * til nummer og beløb i stedet for et udokumenteret mobilepay://-link.
   */
  supportsPrefilledP2pLink: false,
} as const;

export const PLATFORM_NAME = "VagtBro";
export const TERMS_VERSION = "2026-12-mvp";
export const CONSENT_VERSION = "2026-12-30-v1";

/**
 * Tydelige ansvarsfraskrivelser til brug på vagter, matches og betalingsanmodninger.
 * Skal altid gennemgås af en advokat inden kommerciel lancering.
 */
export const DISCLAIMERS = {
  intermediaryShort:
    "Platformen formidler kun kontakt mellem restaurant og medarbejder. Platformen er ikke arbejdsgiver, ikke vikarbureau og håndterer aldrig løn eller penge.",
  agreementBanner:
    "Aftalen indgås direkte mellem restauranten og medarbejderen. Restauranten har ansvaret for ansættelsesforhold, arbejdsmiljø, skat, ATP, feriepenge og forsikring.",
  paymentBanner:
    "Platformen rører aldrig penge og verificerer ikke betalinger. Beløbet er kun en oplysning om det, parterne selv har aftalt, og statusserne er parternes egne markeringer.",
  mobilePayBusinessWarning:
    "Juridisk opmærksomhedspunkt: Vipps MobilePays forbrugerbetingelser (afsnit 4.4) forbyder erhvervsmæssig brug af den private app. Brug bankoverførsel eller restaurantens lønsystem til løn, og afklar privat MobilePay-brug med jurist/Vipps MobilePay inden lancering.",
  mobilePayConsentLabel:
    "Jeg giver samtykke til, at mit telefonnummer vises til den matchede restaurant alene med henblik på direkte afregning for denne vagt.",
} as const;
