import type { ReactNode } from "react";

export interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

export function Card({ children, className = "", padding = "md" }: CardProps) {
  return (
    <section
      className={`rounded-2xl border border-line bg-surface shadow-sm ${paddingClasses[padding]} ${className}`}
    >
      {children}
    </section>
  );
}
