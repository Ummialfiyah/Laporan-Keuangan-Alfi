import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type StatTone = "emerald" | "gold" | "sky" | "violet" | "amber" | "rose";

const toneStyles: Record<StatTone, { icon: string; glow: string }> = {
  emerald: {
    icon: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    glow: "bg-emerald-400/14",
  },
  gold: {
    icon: "border-yellow-400/20 bg-yellow-400/10 text-yellow-300",
    glow: "bg-yellow-400/12",
  },
  sky: {
    icon: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    glow: "bg-sky-400/12",
  },
  violet: {
    icon: "border-violet-400/20 bg-violet-400/10 text-violet-300",
    glow: "bg-violet-400/12",
  },
  amber: {
    icon: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    glow: "bg-amber-400/12",
  },
  rose: {
    icon: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    glow: "bg-rose-400/12",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
  className,
  delayClass,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  className?: string;
  delayClass?: string;
}) {
  const styles = toneStyles[tone];
  return (
    <div
      className={cn(
        "surface-card animate-fade-up relative overflow-hidden rounded-2xl p-4.5 sm:p-5",
        delayClass,
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-12 -right-10 size-32 rounded-full blur-3xl",
          styles.glow,
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-white/50">{label}</p>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl border",
            styles.icon,
          )}
        >
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p className="relative mt-3 font-display text-[25px] leading-none font-bold tracking-[-0.03em] text-white tabular-nums sm:text-[27px]">
        {value}
      </p>
      {hint ? (
        <div className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/45">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
