import type { MilestonesOverview, VaccinationOverview } from "@golden-age/shared";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Baby,
  Bell,
  Blocks,
  CheckCircle2,
  Plus,
  Sparkles,
  Stethoscope,
  Syringe,
  UserCircle,
  Utensils,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useSelectedChild } from "../../components/layout/ChildContext";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { CardSkeleton, Skeleton } from "../../components/ui/Skeleton";
import { VaccinationStatusBadge } from "../../components/ui/VaccinationStatusBadge";
import { getGrowthSummaryApi } from "../../features/growth/api";
import { getRemindersApi } from "../../features/notifications/api";
import { apiClient } from "../../lib/api-client";

function getStatusMeta(color: string | null | undefined, t: (key: string) => string) {
  if (color === "green") return { label: t("dashboard.statusHealthy"), variant: "success" as const };
  if (color === "yellow")
    return { label: t("dashboard.statusAttention"), variant: "warning" as const };
  if (color === "red") return { label: t("dashboard.statusBelow"), variant: "danger" as const };
  return { label: t("dashboard.statusUnknown"), variant: "neutral" as const };
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const { selected, loading, error, retry } = useSelectedChild();
  const id = selected?.id;

  const growth = useQuery({
    queryKey: ["dashboard-growth", id],
    enabled: !!id,
    queryFn: () => getGrowthSummaryApi(id ?? ""),
  });
  const vaccines = useQuery({
    queryKey: ["vaccinations", id],
    enabled: !!id,
    queryFn: () =>
      apiClient.get(`api/v1/children/${id}/vaccinations`).json<{ data: VaccinationOverview }>(),
  });
  const milestones = useQuery({
    queryKey: ["milestones", id],
    enabled: !!id,
    queryFn: () =>
      apiClient.get(`api/v1/children/${id}/milestones`).json<{ data: MilestonesOverview }>(),
  });
  const reminders = useQuery({
    queryKey: ["reminders"],
    queryFn: getRemindersApi,
  });

  const overdueCount = reminders.data?.filter((r) => r.overdue).length ?? 0;

  const worstGrowthColor = [
    growth.data?.data.latestWeight?.statusColor,
    growth.data?.data.latestHeight?.statusColor,
  ]
    .filter(Boolean)
    .reduce<string | null>((worst, c) => {
      if (!c) return worst;
      if (!worst || c === "red" || (c === "yellow" && worst === "green")) return c;
      return worst;
    }, null);

  const growthStatus = getStatusMeta(worstGrowthColor, t);

  const quickActions = id
    ? [
        { label: t("dashboard.actionRecordGrowth"), to: `/children/${id}/growth?add=true`, icon: Activity },
        { label: t("dashboard.actionRecordVaccination"), to: `/children/${id}/vaccinations`, icon: Syringe },
        { label: t("dashboard.actionTrackMilestones"), to: `/children/${id}/milestones`, icon: Sparkles },
        { label: t("nav.play"), to: `/children/${id}/play`, icon: Blocks },
        { label: t("dashboard.actionTrackNutrition"), to: `/children/${id}/nutrition`, icon: Utensils },
        { label: t("dashboard.actionMedicalHistory"), to: `/children/${id}/medical`, icon: Stethoscope },
        { label: t("dashboard.actionChildProfile"), to: `/children/${id}`, icon: UserCircle },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Page greeting header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {t("dashboard.eyebrow")}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("dashboard.title")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">{t("dashboard.subtitle")}</p>
        </div>
        <Link
          to="/children/new"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("common.addChild")}
        </Link>
      </header>

      {/* Compact reminders strip */}
      <section
        aria-label={t("dashboard.reminders")}
        className={`rounded-2xl border px-4 py-3 sm:px-5 ${
          reminders.data && reminders.data.length > 0
            ? overdueCount > 0
              ? "border-rose-200 bg-rose-50/70"
              : "border-amber-200 bg-amber-50/70"
            : "border-line bg-surface"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {reminders.data && reminders.data.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <Bell
                className={`h-4 w-4 shrink-0 ${overdueCount > 0 ? "text-rose-600" : "text-amber-600"}`}
                aria-hidden="true"
              />
            )}
            <h2 className="text-sm font-semibold text-ink">{t("dashboard.reminders")}</h2>
            {reminders.isSuccess && reminders.data.length === 0 && (
              <span className="text-sm text-ink-muted">· {t("dashboard.allCaughtUp")}</span>
            )}
          </div>
          {overdueCount > 0 && (
            <Badge variant="danger">{t("common.overdueCount", { count: overdueCount })}</Badge>
          )}
        </div>

        {reminders.isPending ? (
          <div className="mt-2">
            <Skeleton className="h-4 w-48" />
          </div>
        ) : reminders.isError ? (
          <button
            type="button"
            onClick={() => void reminders.refetch()}
            className="mt-2 text-xs font-semibold text-teal-700 hover:underline"
          >
            {t("dashboard.unableLoadReminders")}
          </button>
        ) : (
          reminders.data &&
          reminders.data.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2">
              {reminders.data.map((r) => (
                <li
                  key={`${r.childId}-${r.type}-${r.title}-${r.dueDate}`}
                  className="flex items-center gap-2 text-sm"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                      r.overdue ? "bg-rose-500" : "bg-amber-500"
                    }`}
                  />
                  <span className="font-medium text-ink">{r.title}</span>
                  <span className="text-xs text-ink-muted">
                    {r.childName} · {r.overdue ? t("common.overdue") : t("common.due")} {r.dueDate}
                  </span>
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      {/* Main content area — max 3 primary cards per AGENTS.md */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={3} />
          <CardSkeleton lines={3} />
        </div>
      ) : error ? (
        <EmptyState
          title={t("common.unableLoadChildren")}
          action={
            <button
              type="button"
              onClick={() => void retry()}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {t("dashboard.retryAction")}
            </button>
          }
        />
      ) : !selected ? (
        <EmptyState
          icon={<Baby className="h-6 w-6" />}
          title={t("dashboard.addFirstChildTitle")}
          description={t("dashboard.addFirstChildAction")}
          action={
            <Link
              to="/children/new"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("common.addChild")}
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
            {/* Primary Card 1: Growth overview */}
            <Card className="flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Activity className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-semibold text-ink">{t("dashboard.growthTitle")}</h2>
                  </div>
                  {(growth.data?.data.latestWeight || growth.data?.data.latestHeight) && (
                    <Badge variant={growthStatus.variant}>{growthStatus.label}</Badge>
                  )}
                </div>

                {growth.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ) : growth.isError ? (
                  <button
                    type="button"
                    onClick={() => void growth.refetch()}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    {t("dashboard.unableLoadGrowth")}
                  </button>
                ) : growth.data?.data.latestWeight || growth.data?.data.latestHeight ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-surface-warm p-3">
                        <p className="text-xs font-medium text-ink-subtle">{t("dashboard.weight")}</p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                          {growth.data.data.latestWeight?.value ?? "—"}
                          {growth.data.data.latestWeight && (
                            <span className="ml-1 text-sm font-normal text-ink-muted">kg</span>
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl bg-surface-warm p-3">
                        <p className="text-xs font-medium text-ink-subtle">{t("dashboard.height")}</p>
                        <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                          {growth.data.data.latestHeight?.value ?? "—"}
                          {growth.data.data.latestHeight && (
                            <span className="ml-1 text-sm font-normal text-ink-muted">cm</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-ink-subtle">
                      {growth.data.data.lastMeasurementDate
                        ? t("dashboard.lastMeasured", {
                            date: new Date(growth.data.data.lastMeasurementDate).toLocaleDateString(),
                          })
                        : `${t("dashboard.totalRecords")}: ${growth.data.data.totalRecords}`}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("dashboard.noGrowthRecords")}</p>
                )}
              </div>

              <Link
                to={`/children/${id}/growth`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800"
              >
                {t("dashboard.viewGrowth")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            {/* Primary Card 2: Vaccination records */}
            <Card className="flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Syringe className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-ink">{t("dashboard.vaccinesTitle")}</h2>
                </div>

                {vaccines.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-9 w-1/2" />
                    <Skeleton className="h-2.5 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ) : vaccines.isError ? (
                  <button
                    type="button"
                    onClick={() => void vaccines.refetch()}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    {t("dashboard.unableLoadVaccines")}
                  </button>
                ) : vaccines.data?.data.available ? (
                  <div className="space-y-3">
                    <p className="text-3xl font-bold tabular-nums text-ink">
                      {vaccines.data.data.summary.completed}
                      <span className="ml-1.5 text-sm font-normal text-ink-muted">
                        {t("dashboard.dosesRecorded", { total: vaccines.data.data.summary.total })}
                      </span>
                    </p>
                    <ProgressBar
                      value={vaccines.data.data.summary.progressPercent}
                      label={t("common.recordingProgress")}
                      tone="teal"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <VaccinationStatusBadge status={vaccines.data.data.nationalStatus} compact />
                    </div>
                    <p className="text-xs text-ink-subtle">
                      {t("dashboard.recordingProgressNote")}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("dashboard.scheduleUnavailable")}</p>
                )}
              </div>

              <Link
                to={`/children/${id}/vaccinations`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800"
              >
                {t("dashboard.manageVaccinations")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            {/* Primary Card 3: Developmental milestones */}
            <Card className="flex flex-col justify-between gap-5 md:col-span-2 xl:col-span-1">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-ink">
                    {t("dashboard.milestonesTitle")}
                  </h2>
                </div>

                {milestones.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-9 w-1/2" />
                    <Skeleton className="h-2.5 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ) : milestones.isError ? (
                  <button
                    type="button"
                    onClick={() => void milestones.refetch()}
                    className="text-sm font-medium text-teal-700 hover:underline"
                  >
                    {t("dashboard.unableLoadMilestones")}
                  </button>
                ) : milestones.data?.data ? (
                  <div className="space-y-3">
                    <p className="text-3xl font-bold tabular-nums text-ink">
                      {milestones.data.data.summary.totalAchieved}
                      <span className="ml-1.5 text-sm font-normal text-ink-muted">
                        {t("dashboard.milestonesAchieved", {
                          total: milestones.data.data.summary.totalMilestones,
                        })}
                      </span>
                    </p>
                    <ProgressBar
                      value={milestones.data.data.summary.overallPercentage}
                      label={t("dashboard.milestonesTitle")}
                      tone="emerald"
                    />
                    <p className="text-xs text-ink-muted">
                      {t("dashboard.currentAgeRange")}{" "}
                      <span className="font-semibold text-teal-700">
                        {milestones.data.data.ageGroups.find((g) => g.isCurrentAge)?.label ?? "—"}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("dashboard.noMilestones")}</p>
                )}
              </div>

              <Link
                to={`/children/${id}/milestones`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800"
              >
                {t("dashboard.manageMilestones")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          </div>

          {/* Compact quick-action shortcut row (not a 4th primary card) */}
          <section aria-label={t("dashboard.quickActions")} className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              {t("dashboard.quickActions")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
                  >
                    <Icon className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    {action.label}
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
