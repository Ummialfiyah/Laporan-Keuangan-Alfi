import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { cn } from "@/lib/cn";

export function PageShell({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <div className={cn("app-bg flex min-h-dvh flex-col", className)}>
      <SiteHeader />
      <main className={cn("relative flex-1", contentClassName)}>{children}</main>
      <SiteFooter />
    </div>
  );
}
