"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PLATFORM_NAME, type Profile } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (!active) return;
        if (!data.user) {
          setLoggedIn(false);
          setProfile(null);
          return;
        }
        setLoggedIn(true);
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();
        if (active && prof) setProfile(prof as Profile);
      } catch {
        // Ignorer hvis env ikke er sat
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setLoggedIn(false);
    setProfile(null);
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/vagter", label: "Jobfeed" },
    ...(profile?.role === "restaurant" ? [{ href: "/vagter/opret", label: "Opret vagt" }] : []),
    { href: "/match", label: "Matches & chat" },
    { href: "/profil", label: "Profil & niveau" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm text-white">
            VB
          </span>
          <span>{PLATFORM_NAME}</span>
          <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
            MVP
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {loggedIn &&
            navLinks.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "rounded-md px-3 py-2 text-sm font-medium transition " +
                    (active
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900")
                  }
                >
                  {item.label}
                </Link>
              );
            })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {loggedIn ? (
            <>
              <span className="text-xs text-slate-600">
                {profile?.restaurant_name || profile?.display_name || "Indlogget"}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Log ud
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Log ind
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Opret konto
              </Link>
            </>
          )}
        </div>

        {/* Mobil-menu knap */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Åbn menu"
          className="inline-flex items-center rounded-md border border-slate-300 px-2.5 py-1.5 text-sm font-medium text-slate-700 md:hidden"
        >
          {menuOpen ? "Luk" : "Menu"}
        </button>
      </div>

      {/* Mobil-dropdown */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            {loggedIn ? (
              <>
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="mt-1 rounded-md border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  Log ud
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Log ind
                </Link>
                <Link
                  href="/auth/signup"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white"
                >
                  Opret konto
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
