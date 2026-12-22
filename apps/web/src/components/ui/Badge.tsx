import type { ReactNode } from "react";

export type BadgeVariant = "neutral" | "teal" | "success" | "warning" | "danger";

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-ink-muted border-line",
  teal: "bg-teal-50 text-teal-800 border-teal-200/70",
  success: "bg-emerald-50 text-emerald-700 border-emerald-100",
  warning: "bg-amber-50 text-amber-700 border-amber-200/80",
  danger: "bg-rose-50 text-rose-700 border-rose-100",
};

export function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
