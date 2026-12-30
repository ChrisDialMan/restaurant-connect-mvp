import type { Metadata } from "next";
import "./globals.css";
import { PLATFORM_NAME, DISCLAIMERS } from "@rc/shared";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: PLATFORM_NAME + " – Dansk restaurant-matchmaking",
  description:
    "Ren matchmaking mellem danske restauranter og personale. Platformen er ikke arbejdsgiver og håndterer aldrig penge.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-5 text-xs text-slate-600 space-y-1">
            <p className="font-medium text-slate-800">{PLATFORM_NAME} (MVP – Web)</p>
            <p>{DISCLAIMERS.intermediaryShort}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
