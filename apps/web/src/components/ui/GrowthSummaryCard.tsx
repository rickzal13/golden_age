import { Badge } from "./Badge";
import { Card } from "./Card";

interface GrowthSummaryCardProps {
  latestWeight: { value: number; statusColor: string | null } | null;
  latestHeight: { value: number; statusColor: string | null } | null;
  lastMeasurementDate: string | null;
  totalRecords: number;
}

function getStatusBadge(color: string | null) {
  if (color === "green") return { label: "Healthy Range", variant: "success" as const };
  if (color === "yellow") return { label: "Needs Attention", variant: "warning" as const };
  if (color === "red") return { label: "Below Range", variant: "danger" as const };
  return { label: "Pending", variant: "neutral" as const };
}

function StatusIndicator({ color }: { color: string | null }) {
  if (!color) return null;
  const bg =
    color === "green" ? "bg-emerald-500" : color === "yellow" ? "bg-amber-500" : "bg-rose-500";
  return <span aria-hidden="true" className={`inline-block h-2 w-2 rounded-full ${bg}`} />;
}

export function GrowthSummaryCard({
  latestWeight,
  latestHeight,
  lastMeasurementDate,
  totalRecords,
}: GrowthSummaryCardProps) {
  if (!latestWeight && !latestHeight) return null;

  const worstColor = [latestWeight?.statusColor, latestHeight?.statusColor]
    .filter(Boolean)
    .reduce<string | null>((worst, c) => {
      if (!c) return worst;
      if (!worst || c === "red" || (c === "yellow" && worst === "green")) return c;
      return worst;
    }, null);

  const badge = getStatusBadge(worstColor);

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Growth Summary</h3>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {latestWeight && (
          <div className="rounded-xl bg-surface-warm p-3">
            <p className="text-xs font-medium text-ink-subtle">Weight</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums text-ink">
              <span>
                {latestWeight.value}
                <span className="ml-1 text-xs font-normal text-ink-muted">kg</span>
              </span>
              <StatusIndicator color={latestWeight.statusColor} />
            </p>
          </div>
        )}
        {latestHeight && (
          <div className="rounded-xl bg-surface-warm p-3">
            <p className="text-xs font-medium text-ink-subtle">Height</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums text-ink">
              <span>
                {latestHeight.value}
                <span className="ml-1 text-xs font-normal text-ink-muted">cm</span>
              </span>
              <StatusIndicator color={latestHeight.statusColor} />
            </p>
          </div>
        )}
        <div className="rounded-xl bg-surface-warm p-3">
          <p className="text-xs font-medium text-ink-subtle">Total Records</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-ink">{totalRecords}</p>
        </div>
      </div>
      {lastMeasurementDate && (
        <p className="text-xs text-ink-subtle">
          Last measurement: {new Date(lastMeasurementDate).toLocaleDateString()}
        </p>
      )}
    </Card>
  );
}
