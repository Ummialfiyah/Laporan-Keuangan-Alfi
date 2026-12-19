import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "gold";
type Size = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-emerald-400 to-emerald-500 text-emerald-950 shadow-lg shadow-emerald-500/20 hover:from-emerald-300 hover:to-emerald-400 hover:shadow-emerald-400/25 active:from-emerald-400 active:to-emerald-500",
  secondary:
    "border border-white/10 bg-white/[0.06] text-white hover:border-white/20 hover:bg-white/[0.1]",
  outline:
    "border border-emerald-400/35 bg-emerald-400/[0.06] text-emerald-200 hover:border-emerald-300/60 hover:bg-emerald-400/[0.12] hover:text-emerald-100",
  ghost: "text-white/65 hover:bg-white/[0.07] hover:text-white",
  danger:
    "border border-rose-400/25 bg-rose-500/10 text-rose-200 hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-100",
  gold: "bg-gradient-to-b from-amber-300 to-amber-400 text-amber-950 shadow-lg shadow-amber-400/15 hover:from-amber-200 hover:to-amber-300",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-9 rounded-xl px-3.5 text-[13px] gap-1.5",
  md: "h-11 rounded-xl px-4.5 text-sm gap-2",
  lg: "h-12 rounded-2xl px-5.5 text-[15px] gap-2",
  icon: "size-10 rounded-xl",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a100d] disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
