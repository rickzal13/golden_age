import type { ReactNode } from "react";
import { ProgressBar } from "./ProgressBar";

interface MilestoneProgressBarProps {
  label: string;
  achieved: number;
  total: number;
  percentage: number;
  icon?: ReactNode;
}

export function MilestoneProgressBar({
  label,
  achieved,
  total,
  percentage,
  icon,
}: MilestoneProgressBarProps) {
  return (
    <div className="space-y-2 rounded-xl bg-surface-warm p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-ink">
          {icon && (
            <span aria-hidden="true" className="text-teal-700">
              {icon}
            </span>
          )}
          <span>{label}</span>
        </span>
        <span className="font-semibold tabular-nums text-ink-muted">
          {achieved}/{total} ({percentage}%)
        </span>
      </div>
      <ProgressBar
        value={percentage}
        label={label}
        tone={percentage === 100 ? "emerald" : "teal"}
      />
    </div>
  );
}
