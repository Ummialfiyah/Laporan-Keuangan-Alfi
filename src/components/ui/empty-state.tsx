import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/45">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold tracking-[-0.02em] text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-white/45">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
