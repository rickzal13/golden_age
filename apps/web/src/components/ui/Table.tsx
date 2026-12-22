import type { ReactNode } from "react";

export function Table({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className={`w-full border-collapse text-left text-sm ${className}`}>{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-line bg-surface-warm text-xs text-ink-muted">{children}</thead>;
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

export function TableRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <tr className={`transition-colors hover:bg-surface-warm/60 ${className}`}>{children}</tr>;
}

export function TableHeaderCell({
  children,
  className = "",
}: { children: ReactNode; className?: string }) {
  return <th className={`px-4 py-3 font-semibold uppercase tracking-wide ${className}`}>{children}</th>;
}

export function TableCell({
  children,
  className = "",
}: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-ink ${className}`}>{children}</td>;
}
