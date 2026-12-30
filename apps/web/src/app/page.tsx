import Link from "next/link";
import { PLATFORM_NAME } from "@rc/shared";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="hero-gradient relative overflow-hidden rounded-3xl border border-teal-100 p-8 sm:p-12">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-teal-200/40 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <div
                aria-hidden="true"
                className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-lg font-extrabold tracking-tight text-white shadow-md ring-1 ring-teal-800/10"
              >
                VB
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-amber-400 ring-2 ring-white" />
              </div>
              <span className="text-xl font-bold text-teal-700">VagtBro</span>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Dansk restaurant-matchmaking · MVP
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Find ledige vagter og dygtigt personale – helt direkte.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              {PLATFORM_NAME} forbinder restauranter, caféer og barer med tjenere, kokke, bartendere og opvaskere. I aftaler vilkår og afregner direkte med hinanden.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/auth/signup"
                className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                Kom i gang gratis
              </Link>
              <Link
                href="/vagter"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Se jobfeed
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-gradient-to-br from-teal-100 via-white to-amber-100 shadow-xl ring-1 ring-teal-100">
              <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-teal-300/50 blur-2xl" />
              <div className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-amber-300/50 blur-2xl" />
              <div className="relative flex h-full flex-col justify-center gap-4 p-10">
                {[
                  { title: "Tjener · Fredag 18–23", sub: "Bistro Nørrebro · Ny vagt", tone: "teal" },
                  { title: "Match!", sub: "Sofie ↔ Havnens Køkken", tone: "amber" },
                  { title: "Kok · Lørdag 16–22", sub: "Vesterbro · 3 ansøgere", tone: "teal" },
                ].map((c, i) => (
                  <div
                    key={c.title}
                    className={`flex items-center gap-4 rounded-2xl bg-white/90 p-4 shadow-md backdrop-blur ${i === 1 ? "ml-12" : ""}`}
                  >
                    <div
                      className={`h-11 w-11 shrink-0 rounded-full ${c.tone === "amber" ? "bg-amber-400" : "bg-teal-600"}`}
                    />
                    <div>
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="text-sm text-slate-500">{c.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <DisclaimerBanner variant="intermediary" className="mt-8" />
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold text-slate-900">Sådan fungerer det</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Simpel onboarding",
              desc: "Log ind med Google eller e-mail. Restauranter angiver CVR.",
              icon: "✓",
            },
            {
              title: "Jobfeed & match",
              desc: "Filtrér på bydel, dato og rolle. Match med ét klik.",
              icon: "📋",
            },
            {
              title: "Live chat",
              desc: "Aftal detaljer direkte i chatten – kun for jer to.",
              icon: "💬",
            },
            {
              title: "Betaling uden mellemmand",
              desc: "Send beløb og brug MobilePay/Vipps direkte.",
              icon: "💰",
            },
            {
              title: "Gensidige ratings",
              desc: "Giv 1–5 stjerner efter hver vagt.",
              icon: "⭐",
            },
            {
              title: "Niveauer & Premium",
              desc: "Byg status gennem mange gennemførte vagter.",
              icon: "🏆",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="mb-3 text-2xl">{card.icon}</div>
              <h3 className="text-lg font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
