import { Activity, ArrowLeft, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "../../../../components/ui/Card";
import { EmptyState } from "../../../../components/ui/EmptyState";
import { GrowthSummaryCard } from "../../../../components/ui/GrowthSummaryCard";
import { CardSkeleton, Skeleton } from "../../../../components/ui/Skeleton";
import { type ChartData, getChartDataApi } from "../../../../features/growth/api";
import { useGrowthSummary } from "../../../../features/growth/hooks/useGrowthSummary";

interface MergedRow {
  ageMonths: number;
  p3?: number;
  p15?: number;
  p50?: number;
  p85?: number;
  p97?: number;
  childValue?: number;
  childDate?: string;
  childPercentile?: number | null;
  childStatusColor?: string | null;
}

const CURVE_META: Record<number, { color: string; dash?: string; width: number; label: string }> = {
  3: { color: "#fb7185", dash: "4 4", width: 1.25, label: "3rd" },
  15: { color: "#fbbf24", dash: "4 4", width: 1.25, label: "15th" },
  50: { color: "#10b981", width: 1.75, label: "50th" },
  85: { color: "#fbbf24", dash: "4 4", width: 1.25, label: "85th" },
  97: { color: "#fb7185", dash: "4 4", width: 1.25, label: "97th" },
};

const CHART_TABS = [
  { key: "wfa", label: "Weight", fullLabel: "Weight-for-Age", unit: "kg" },
  { key: "hfa", label: "Height", fullLabel: "Height-for-Age", unit: "cm" },
  { key: "hcfa", label: "Head", fullLabel: "Head Circumference", unit: "cm" },
] as const;

function getDotFill(color: string | null | undefined): string {
  if (color === "green") return "#10b981";
  if (color === "yellow") return "#f59e0b";
  if (color === "red") return "#f43f5e";
  return "#0d9488";
}

function getStatusText(color: string | null | undefined): { label: string; className: string } {
  if (color === "green") return { label: "Healthy Range", className: "text-emerald-700" };
  if (color === "yellow") return { label: "Needs Attention", className: "text-amber-700" };
  return { label: "Below Range", className: "text-rose-700" };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: MergedRow }>;
  chartLabel: string;
  unit: string;
}

function GrowthTooltip({ active, payload, chartLabel, unit }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const hasChildPoint = typeof row.childValue === "number";
  const status = row.childStatusColor ? getStatusText(row.childStatusColor) : null;

  return (
    <div className="rounded-xl border border-line bg-surface p-3 text-xs shadow-md">
      {hasChildPoint ? (
        <div className="space-y-1">
          {row.childDate && (
            <p className="font-semibold text-ink">
              {new Date(row.childDate).toLocaleDateString()}
            </p>
          )}
          <p className="font-bold tabular-nums text-teal-800">
            {chartLabel.split("-")[0]}: {row.childValue} {unit}
          </p>
          <p className="tabular-nums text-ink-muted">Age: {row.ageMonths} months</p>
          {row.childPercentile != null && (
            <p className="tabular-nums text-ink-muted">WHO: {row.childPercentile}th percentile</p>
          )}
          {status && <p className={`font-semibold ${status.className}`}>{status.label}</p>}
        </div>
      ) : (
        <div className="space-y-1">
          <p className="font-semibold text-ink tabular-nums">Age: {row.ageMonths} months</p>
          {row.p50 != null && (
            <p className="tabular-nums text-emerald-700">
              WHO 50th: {row.p50.toFixed(1)} {unit}
            </p>
          )}
          {row.p3 != null && row.p97 != null && (
            <p className="tabular-nums text-ink-subtle">
              Range (3rd–97th): {row.p3.toFixed(1)}–{row.p97.toFixed(1)} {unit}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface ChildDotProps {
  cx?: number;
  cy?: number;
  payload?: MergedRow;
}

function ChildMeasurementDot({ cx, cy, payload }: ChildDotProps) {
  if (cx == null || cy == null || typeof payload?.childValue !== "number") return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill={getDotFill(payload.childStatusColor)}
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
}

export default function GrowthChartPage() {
  const { childId, chartType } = useParams<{ childId: string; chartType: string }>();
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const { summary } = useGrowthSummary(childId);

  useEffect(() => {
    if (!childId || !chartType) return;
    setLoading(true);
    setError(false);
    getChartDataApi(childId, chartType)
      .then((res) => {
        setChartData(res.data);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [childId, chartType]);

  const activeTab = CHART_TABS.find((t) => t.key === chartType) ?? CHART_TABS[0];

  const { rows, maxAge, yDomain } = useMemo(() => {
    if (!chartData) {
      return { rows: [] as MergedRow[], maxAge: 24, yDomain: [0, 20] as [number, number] };
    }

    const byAge = new Map<number, MergedRow>();
    const ensure = (age: number) => {
      const key = Number(age.toFixed(2));
      let row = byAge.get(key);
      if (!row) {
        row = { ageMonths: key };
        byAge.set(key, row);
      }
      return row;
    };

    let minV = Number.POSITIVE_INFINITY;
    let maxV = Number.NEGATIVE_INFINITY;
    let maxA = 0;

    for (const curve of chartData.percentileCurves) {
      const prop = `p${curve.percentile}` as "p3" | "p15" | "p50" | "p85" | "p97";
      for (const p of curve.points) {
        const row = ensure(p.age_months);
        row[prop] = p.value;
        minV = Math.min(minV, p.value);
        maxV = Math.max(maxV, p.value);
        maxA = Math.max(maxA, p.age_months);
      }
    }

    for (const p of chartData.points) {
      const row = ensure(p.ageMonths);
      row.childValue = p.value;
      row.childDate = p.date;
      row.childPercentile = p.percentile;
      row.childStatusColor = p.statusColor;
      minV = Math.min(minV, p.value - 0.5);
      maxV = Math.max(maxV, p.value + 0.5);
      maxA = Math.max(maxA, p.ageMonths);
    }

    const sorted = [...byAge.values()].sort((a, b) => a.ageMonths - b.ageMonths);
    const domainMin = Number.isFinite(minV) ? Math.max(0, Math.floor(minV)) : 0;
    const domainMax = Number.isFinite(maxV) ? Math.ceil(maxV) : 20;

    return {
      rows: sorted,
      maxAge: maxA > 0 ? Math.ceil(maxA) : 24,
      yDomain: [domainMin, domainMax] as [number, number],
    };
  }, [chartData]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-4 w-32" />
        <CardSkeleton lines={2} />
        <CardSkeleton lines={6} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to={`/children/${childId}/growth`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to records
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            WHO Growth Standards
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {activeTab.fullLabel}
          </h1>
        </div>
        <div className="flex rounded-xl border border-line bg-surface-warm p-1">
          {CHART_TABS.map((ct) => (
            <Link
              key={ct.key}
              to={`/children/${childId}/growth/chart/${ct.key}`}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                chartType === ct.key
                  ? "bg-surface text-teal-800 shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {ct.label}
            </Link>
          ))}
        </div>
      </header>

      <GrowthSummaryCard
        latestWeight={summary.latestWeight}
        latestHeight={summary.latestHeight}
        lastMeasurementDate={summary.lastMeasurementDate}
        totalRecords={summary.totalRecords}
      />

      {error ? (
        <EmptyState
          title="Unable to load growth chart."
          description="Please check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Retry
            </button>
          }
        />
      ) : !chartData?.points?.length ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="No chart data available"
          description={`Add your first ${activeTab.label.toLowerCase()} measurement to plot it against WHO percentiles.`}
          action={
            <Link
              to={`/children/${childId}/growth?add=true`}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Measurement
            </Link>
          }
        />
      ) : (
        <Card className="space-y-4">
          <div className="h-[320px] w-full sm:h-[420px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 12, right: 16, left: 0, bottom: 12 }}>
                <CartesianGrid stroke="#e8e4dc" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="ageMonths"
                  type="number"
                  domain={[0, maxAge]}
                  tick={{ fill: "#788582", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e8e4dc" }}
                  label={{
                    value: "Age (months)",
                    position: "insideBottom",
                    offset: -6,
                    fill: "#788582",
                    fontSize: 11,
                  }}
                />
                <YAxis
                  domain={yDomain}
                  tick={{ fill: "#788582", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={42}
                  unit={` ${activeTab.unit}`}
                />
                <Tooltip
                  content={
                    <GrowthTooltip chartLabel={activeTab.fullLabel} unit={activeTab.unit} />
                  }
                />
                {([3, 15, 50, 85, 97] as const).map((pct) => {
                  const meta = CURVE_META[pct];
                  if (!meta) return null;
                  return (
                    <Line
                      key={pct}
                      type="monotone"
                      dataKey={`p${pct}`}
                      name={`${meta.label} percentile`}
                      stroke={meta.color}
                      strokeWidth={meta.width}
                      strokeDasharray={meta.dash}
                      dot={false}
                      activeDot={false}
                      connectNulls
                      isAnimationActive={false}
                    />
                  );
                })}
                <Line
                  type="monotone"
                  dataKey="childValue"
                  name="Child"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  connectNulls
                  dot={<ChildMeasurementDot />}
                  activeDot={{ r: 7, fill: "#0d9488", stroke: "#ffffff", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" aria-hidden="true" />
              Child measurements
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded bg-emerald-500" aria-hidden="true" />
              50th (median)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded border-t-2 border-dashed border-amber-400" aria-hidden="true" />
              15th / 85th
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded border-t-2 border-dashed border-rose-400" aria-hidden="true" />
              3rd / 97th
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
