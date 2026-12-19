"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  ChartColumn,
  ClipboardList,
  Heart,
  PiggyBank,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/cn";

type HomeFeature = {
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
  tileClass: string;
  iconClass: string;
};

const FEATURES: HomeFeature[] = [
  {
    title: "Input Alur Dana",
    subtitle: "Catat dana masuk dan keluar",
    href: "/input-koin",
    icon: Wallet,
    tileClass:
      "border-emerald-300/25 bg-[linear-gradient(145deg,rgba(16,185,129,0.34)_0%,rgba(6,78,59,0.6)_55%,rgba(4,47,36,0.75)_100%)]",
    iconClass: "text-emerald-200 drop-shadow-[0_0_12px_rgba(52,211,153,0.45)]",
  },
  {
    title: "Input Penggunaan Dana",
    subtitle: "Catat pengeluaran harian",
    href: "/mobil-amanat",
    icon: ReceiptText,
    tileClass:
      "border-sky-300/25 bg-[linear-gradient(145deg,rgba(14,165,233,0.34)_0%,rgba(12,74,110,0.6)_55%,rgba(7,40,61,0.75)_100%)]",
    iconClass: "text-sky-200 drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]",
  },
  {
    title: "Rencana Pembelian",
    subtitle: "Susun rencana belanja",
    href: "/perolehan-koin",
    icon: ClipboardList,
    tileClass:
      "border-violet-300/25 bg-[linear-gradient(145deg,rgba(139,92,246,0.34)_0%,rgba(76,29,149,0.6)_55%,rgba(40,16,80,0.75)_100%)]",
    iconClass: "text-violet-200 drop-shadow-[0_0_12px_rgba(167,139,250,0.45)]",
  },
  {
    title: "Wishlist-ku",
    subtitle: "Daftar barang impian",
    href: "/naja-media",
    icon: Heart,
    tileClass:
      "border-rose-300/25 bg-[linear-gradient(145deg,rgba(244,63,94,0.34)_0%,rgba(136,19,55,0.6)_55%,rgba(74,10,30,0.75)_100%)]",
    iconClass: "text-rose-200 drop-shadow-[0_0_12px_rgba(251,113,133,0.45)]",
  },
  {
    title: "Dana Tabungan",
    subtitle: "Pantau saldo tabungan",
    href: "/rekap-penggunaan-mobil",
    icon: PiggyBank,
    tileClass:
      "border-yellow-300/25 bg-[linear-gradient(145deg,rgba(234,179,8,0.34)_0%,rgba(113,63,18,0.6)_55%,rgba(61,35,10,0.75)_100%)]",
    iconClass: "text-amber-200 drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]",
  },
  {
    title: "Rekap Laporan",
    subtitle: "Ringkasan keuangan pribadi",
    href: "/laporan-perolehan-koin",
    icon: ChartColumn,
    tileClass:
      "border-teal-300/25 bg-[linear-gradient(145deg,rgba(20,184,166,0.34)_0%,rgba(17,94,89,0.6)_55%,rgba(9,52,50,0.75)_100%)]",
    iconClass: "text-teal-200 drop-shadow-[0_0_12px_rgba(45,212,191,0.45)]",
  },
];

const DELAY_CLASSES = ["delay-1", "delay-2", "delay-3", "delay-4", "delay-5", "delay-6"];

function handleSpotlight(event: MouseEvent<HTMLAnchorElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export function HomeView() {
  return (
    <div className="home-stage relative flex min-h-dvh flex-col overflow-hidden">
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pt-12 pb-14 sm:px-6 lg:translate-y-[3px] lg:px-8 lg:pt-10 lg:pb-14">
        <div className="flex w-full max-w-[799px] flex-col items-center">
          <h1 className="animate-fade-up max-w-full text-center font-display text-[25px] leading-[1.2] font-bold tracking-[-0.015em] text-balance text-white sm:text-[31px] lg:text-[33px] xl:text-[34px]">
            LAPORAN KEUANGAN ALFI
          </h1>

          <p className="animate-fade-up delay-2 mt-3.5 max-w-[560px] text-center text-[15px] leading-[1.65] text-white/65 sm:text-[17px] sm:leading-[1.68]">
            Laporan penggunaan dan pengeluaran dana pribadi milik saya sendiri
          </p>

          <section
            aria-label="Menu laporan keuangan"
            className="mt-9 grid w-full grid-cols-1 gap-3.5 sm:mt-11 md:grid-cols-2 md:gap-x-[19px] md:gap-y-[18px] lg:mt-[67px]"
          >
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.title}
                  href={feature.href}
                  title={`${feature.title} — ${feature.subtitle}`}
                  aria-label={`${feature.title} — ${feature.subtitle}`}
                  onMouseMove={handleSpotlight}
                  className={cn(
                    "home-card group animate-fade-up relative flex h-[96px] items-center gap-4 rounded-2xl pr-3 pl-5 outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1b3a1b] md:h-[102px] md:gap-[21px] md:rounded-[17px] md:pr-3 md:pl-[22px]",
                    DELAY_CLASSES[index],
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-[54px] shrink-0 place-items-center rounded-[12px] border shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_18px_-6px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.04] md:size-[58px] md:rounded-[13px]",
                      feature.tileClass,
                    )}
                  >
                    <Icon className={cn("size-[26px] md:size-[28px]", feature.iconClass)} strokeWidth={1.9} />
                  </span>

                  <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-[16.5px] leading-[1.3] font-semibold tracking-[0.005em] text-white sm:text-[17.5px] lg:text-[18px]">
                      {feature.title}
                    </span>
                    <span className="mt-1 block truncate text-[13.5px] leading-[1.35] font-normal text-white/60 sm:text-[14.5px]">
                      {feature.subtitle}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="grid size-[36px] shrink-0 place-items-center rounded-full border border-emerald-300/10 bg-[#0d3517]/85 text-[#4ade80] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 group-hover:bg-emerald-400 group-hover:text-emerald-950 group-hover:shadow-[0_0_24px_-2px_rgba(74,222,128,0.7)] md:size-[38px]"
                  >
                    <ArrowUpRight
                      className="size-[17px] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 md:size-[18px]"
                      strokeWidth={2.3}
                    />
                  </span>
                </Link>
              );
            })}
          </section>
        </div>
      </main>
    </div>
  );
}
