import type { NationalVaccinationStatus } from "@golden-age/shared";
import { Check, Clock } from "lucide-react";

interface VaccinationStatusBadgeProps {
  status: NationalVaccinationStatus;
  compact?: boolean;
}

function StatusItem({
  label,
  completed,
  completedCount,
  totalCount,
  missingDoses,
  compact,
}: {
  label: string;
  completed: boolean;
  completedCount: number;
  totalCount: number;
  missingDoses: string[];
  compact?: boolean;
}) {
  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
          completed
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-amber-200 bg-amber-50 text-amber-700"
        }`}
      >
        {completed ? (
          <Check className="h-3 w-3" aria-hidden="true" />
        ) : (
          <span className="tabular-nums">
            {completedCount}/{totalCount}
          </span>
        )}
        <span>{label}</span>
      </span>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-4 ${
        completed ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70"
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${
            completed ? "bg-emerald-600" : "bg-amber-500"
          }`}
        >
          {completed ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Clock className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
        <div>
          <p className="text-sm font-semibold text-ink">{label}</p>
          <p className="text-xs text-ink-muted tabular-nums">
            {completed ? "Lengkap" : `${completedCount} dari ${totalCount} dosis`}
          </p>
        </div>
      </div>
      {!completed && missingDoses.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold text-amber-700 hover:underline">
            {missingDoses.length} dosis belum tercatat
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-ink-muted">
            {missingDoses.map((d) => (
              <li key={d}>• {d}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function VaccinationStatusBadge({ status, compact }: VaccinationStatusBadgeProps) {
  return (
    <div className={compact ? "flex flex-wrap gap-2" : "grid gap-4 sm:grid-cols-2"}>
      <StatusItem
        label="Dasar"
        completed={status.primaryCompleted}
        completedCount={status.primaryCompletedCount}
        totalCount={status.primaryTotalCount}
        missingDoses={status.primaryMissingDoses}
        compact={compact}
      />
      <StatusItem
        label="Booster"
        completed={status.boosterCompleted}
        completedCount={status.boosterCompletedCount}
        totalCount={status.boosterTotalCount}
        missingDoses={status.boosterMissingDoses}
        compact={compact}
      />
    </div>
  );
}
