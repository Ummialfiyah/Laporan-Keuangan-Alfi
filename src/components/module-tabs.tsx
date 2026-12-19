"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ClipboardList, Heart, PiggyBank, ReceiptText, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";

export type ModuleTab = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const FLOW_TABS: ModuleTab[] = [
  { href: "/input-koin", label: "Input Alur Dana", icon: Wallet },
  { href: "/mobil-amanat", label: "Input Penggunaan Dana", icon: ReceiptText },
];

export const PLAN_TABS: ModuleTab[] = [
  { href: "/perolehan-koin", label: "Rencana Pembelian", icon: ClipboardList },
  { href: "/naja-media", label: "Wishlist-ku", icon: Heart },
];

export const SAVINGS_TABS: ModuleTab[] = [
  { href: "/rekap-penggunaan-mobil", label: "Dana Tabungan", icon: PiggyBank },
  { href: "/laporan-perolehan-koin", label: "Rekap Laporan", icon: ChartColumn },
];

export function ModuleTabs({
  items,
  ariaLabel,
  className,
}: {
  items: ModuleTab[];
  ariaLabel: string;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/[0.07] bg-white/[0.03] p-1",
        className,
      )}
    >
      {items.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70",
              active
                ? "bg-emerald-400/14 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(74,222,128,0.2)]"
                : "text-white/50 hover:bg-white/[0.05] hover:text-white/85",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
