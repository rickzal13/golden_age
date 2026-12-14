import type { NationalVaccinationStatus } from "@golden-age/shared";

interface VaccinationStatusBadgeProps {
  status: NationalVaccinationStatus;
  compact?: boolean;
}

function Badge({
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
        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
          completed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
        }`}
      >
        {completed ? "✓" : `${completedCount}/${totalCount}`} {label}
      </span>
    );
  }

  return (
    <div
      className={`rounded-xl border p-4 ${
        completed ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
            completed ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
          }`}
        >
          {completed ? "✓" : `${completedCount}`}
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-900">{label}</p>
          <p className="text-xs text-gray-600">
            {completed ? "Lengkap" : `${completedCount} dari ${totalCount} dosis`}
          </p>
        </div>
      </div>
      {!completed && missingDoses.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-amber-700">
            {missingDoses.length} dosis belum tercatat
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-gray-600">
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
      <Badge
        label="Dasar"
        completed={status.primaryCompleted}
        completedCount={status.primaryCompletedCount}
        totalCount={status.primaryTotalCount}
        missingDoses={status.primaryMissingDoses}
        compact={compact}
      />
      <Badge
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
