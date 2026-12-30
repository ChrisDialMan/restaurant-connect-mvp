import Link from "next/link";
import { PLATFORM_NAME, PAYMENT_BRAND } from "@rc/shared";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Dansk restaurant-matchmaking · MVP
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Find ledige vagter og dygtigt personale – helt direkte.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          {PLATFORM_NAME} forbinder restauranter, caféer og barer med tjenere, kokke, bartendere og
          opvaskere. I aftaler vilkår og afregner direkte med hinanden – platformen er kun mellemmand.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/auth/signup"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Kom i gang gratis
          </Link>
          <Link
            href="/vagter"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Se jobfeed
          </Link>
          <Link
            href="/auth/login"
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Har du allerede en konto? Log ind
          </Link>
        </div>

        <DisclaimerBanner variant="intermediary" className="mt-6" />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Simpel onboarding",
            desc: "Log ind med Google eller e-mail + adgangskode med e-mail-verifikation (ingen SMS). Restauranter angiver dansk CVR.",
          },
          {
            title: "Jobfeed & direkte match",
            desc: "Filtrér på bydel, dato, rolle og akutte vagter. Restauranten vælger blandt ansøgere og opretter et match med ét klik.",
          },
          {
            title: "Live chat pr. match",
            desc: "Aftal mødetid, påklædning og detaljer i chatten (Supabase Realtime) – kun synlig for jer to.",
          },
          {
            title: "Anmod om betaling uden mellemmand",
            desc:
              "Medarbejderen sender et beløbsforslag med kopiknapper til " +
              PAYMENT_BRAND.displayLabel +
              ". Begge parter markerer selv betalt og modtaget.",
          },
          {
            title: "Gensidige bedømmelser",
            desc: "Efter hver gennemført vagt giver både restaurant og medarbejder 1–5 stjerner og en kort kommentar.",
          },
          {
            title: "Anerkendelsesniveauer & Premium",
            desc: "Seks niveauer fra Ny til Top. Premium-badget opnås gennem 100+ bekræftede vagter, høj rating og stærkt fremmøde.",
          },
        ].map((card) => (
          <div key={card.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">{card.title}</h2>
            <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
