"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartColumn,
  ClipboardList,
  Heart,
  Home,
  LockKeyhole,
  Menu,
  PiggyBank,
  ReceiptText,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MAIN_NAV } from "@/lib/data";
import { useAuth } from "@/lib/store";
import { buttonClasses } from "@/components/ui/button";

const DESKTOP_LINKS: Array<{
  label: string;
  href: string;
  match: string[];
}> = [
  { label: "Beranda", href: "/", match: ["/"] },
  {
    label: "Alur Dana",
    href: "/input-koin",
    match: ["/input-koin", "/mobil-amanat"],
  },
  {
    label: "Rencana",
    href: "/perolehan-koin",
    match: ["/perolehan-koin", "/naja-media"],
  },
  {
    label: "Tabungan",
    href: "/rekap-penggunaan-mobil",
    match: ["/rekap-penggunaan-mobil"],
  },
  {
    label: "Laporan",
    href: "/laporan-perolehan-koin",
    match: ["/laporan-perolehan-koin"],
  },
];

const NAV_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  "/": Home,
  "/input-koin": Wallet,
  "/mobil-amanat": ReceiptText,
  "/perolehan-koin": ClipboardList,
  "/naja-media": Heart,
  "/rekap-penggunaan-mobil": PiggyBank,
  "/laporan-perolehan-koin": ChartColumn,
};

export function SiteHeader() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [mobileOpen]);

  function isActive(match: string[]) {
    if (match.includes("/")) return pathname === "/";
    return match.some((item) => pathname === item || pathname.startsWith(`${item}/`));
  }

  return (
    <header className="no-print sticky top-0 z-50 border-b border-white/[0.06] bg-[#08100c]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
          aria-label="Keuangan Alfi — Beranda"
        >
          <span className="leading-none">
            <span className="block font-display text-[16px] font-extrabold tracking-[-0.02em] text-white transition-colors group-hover:text-emerald-200">
              Keuangan Alfi
            </span>
            <span className="mt-1 block text-[11px] font-medium text-white/45">
              Laporan Keuangan Pribadi
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-0.5 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 lg:flex"
        >
          {DESKTOP_LINKS.map((link) => {
            const active = isActive(link.match);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70",
                  active
                    ? "bg-emerald-400/15 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(74,222,128,0.2)]"
                    : "text-white/55 hover:bg-white/[0.05] hover:text-white",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className={buttonClasses({
              variant: isAdmin ? "outline" : "secondary",
              size: "sm",
              className: "rounded-full px-3.5 sm:px-4",
            })}
          >
            {isAdmin ? (
              <ShieldCheck className="size-3.5" aria-hidden="true" />
            ) : (
              <LockKeyhole className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isAdmin ? "Panel Admin" : "Masuk Admin"}</span>
            <span className="sm:hidden">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="grid size-9 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-4.5" aria-hidden="true" />
            ) : (
              <Menu className="size-4.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-nav"
          className="animate-fade-in absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-white/[0.08] bg-[#08100c]/97 shadow-2xl shadow-black/60 backdrop-blur-2xl lg:hidden"
        >
          <nav aria-label="Navigasi seluler" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
            <p className="px-2 pb-2 text-[10px] font-bold tracking-[0.18em] text-white/35 uppercase">
              Menu Keuangan
            </p>
            <div className="grid gap-1 sm:grid-cols-2">
              {MAIN_NAV.map((item) => {
                const Icon = NAV_ICONS[item.href] ?? Wallet;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-emerald-400/12 text-emerald-200"
                        : "text-white/70 hover:bg-white/[0.05] hover:text-white",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-lg border",
                        active
                          ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                          : "border-white/[0.07] bg-white/[0.03] text-white/50",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/[0.08] hover:text-white"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              {isAdmin ? "Buka Panel Admin" : "Masuk Admin"}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
