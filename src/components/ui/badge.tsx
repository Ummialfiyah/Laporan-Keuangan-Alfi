import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone =
  | "emerald"
  | "amber"
  | "sky"
  | "rose"
  | "neutral"
  | "gold"
  | "violet";

const toneClasses: Record<BadgeTone, string> = {
  emerald: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  amber: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  sky: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  rose: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  neutral: "border-white/10 bg-white/[0.06] text-white/65",
  gold: "border-yellow-400/25 bg-yellow-400/10 text-yellow-300",
  violet: "border-violet-400/25 bg-violet-400/10 text-violet-300",
};

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {dot ? <span className="size-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function methodTone(method: string): BadgeTone {
  if (method === "Tunai") return "emerald";
  if (method === "Transfer") return "sky";
  if (method === "QRIS") return "violet";
  if (method === "E-Wallet") return "amber";
  return "neutral";
}

export function flowTypeTone(type: string): BadgeTone {
  return type === "Pemasukan" ? "emerald" : "rose";
}

export function priorityTone(priority: string): BadgeTone {
  if (priority === "Tinggi") return "rose";
  if (priority === "Sedang") return "amber";
  if (priority === "Rendah") return "sky";
  return "neutral";
}

export function planStatusTone(status: string): BadgeTone {
  if (status === "Terealisasi") return "emerald";
  if (status === "Dicicil") return "sky";
  if (status === "Direncanakan") return "amber";
  if (status === "Ditunda") return "neutral";
  return "neutral";
}

export function wishlistStatusTone(status: string): BadgeTone {
  if (status === "Sudah Dibeli") return "emerald";
  if (status === "Dipesan") return "sky";
  if (status === "Diinginkan") return "violet";
  return "neutral";
}
