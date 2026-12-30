import type { MilestonesOverview, VaccinationOverview } from "@golden-age/shared";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Baby,
  Bell,
  Blocks,
  CheckCircle2,
  ClipboardCheck,
  LineChart,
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
import { useAuth } from "../../features/auth/hooks/useAuth";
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
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { user } = useAuth();
  const firstName = user?.fullName?.split(" ")[0] ?? "";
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
        { label: t("nav.play"), to: `/children/${id}/play`, icon: Blocks, mobile: true },
        { label: t("nav.kpsp"), to: `/children/${id}/kpsp`, icon: ClipboardCheck, mobile: true },
        {
          label: t("dashboard.actionTrackNutrition"),
          to: `/children/${id}/nutrition`,
          icon: Utensils,
          mobile: true,
        },
        {
          label: t("dashboard.actionMedicalHistory"),
          to: `/children/${id}/medical`,
          icon: Stethoscope,
          mobile: true,
        },
        {
          label: isId ? "Grafik WHO" : "WHO Chart",
          to: `/children/${id}/growth`,
          icon: LineChart,
          mobile: false,
        },
        {
          label: t("dashboard.actionRecordGrowth"),
          to: `/children/${id}/growth?add=true`,
          icon: Activity,
          mobile: false,
        },
        {
          label: t("dashboard.actionRecordVaccination"),
          to: `/children/${id}/vaccinations`,
          icon: Syringe,
          mobile: false,
        },
        {
          label: t("dashboard.actionTrackMilestones"),
          to: `/children/${id}/milestones`,
          icon: Sparkles,
          mobile: false,
        },
        {
          label: t("dashboard.actionChildProfile"),
          to: `/children/${id}`,
          icon: UserCircle,
          mobile: false,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 sm:space-y-6 sm:p-6 lg:p-8">
      {/* Page greeting header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 sm:text-xs">
            {t("dashboard.eyebrow")}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {firstName ? (
              <>
                <span className="sm:hidden">{isId ? `Halo, ${firstName}` : `Hi, ${firstName}`}</span>
                <span className="hidden sm:inline">{t("dashboard.title")}</span>
              </>
            ) : (
              t("dashboard.title")
            )}
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted sm:text-sm">{t("dashboard.subtitle")}</p>
        </div>
        <Link
          to="/children/new"
          className="hidden items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:inline-flex"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("common.addChild")}
        </Link>
      </header>

      {/* Compact reminders strip (matches Flutter) */}
      <section
        aria-label={t("dashboard.reminders")}
        className={`rounded-2xl border px-3.5 py-3 sm:px-5 ${
          reminders.data && reminders.data.length > 0
            ? overdueCount > 0
              ? "border-rose-200 bg-rose-50"
              : "border-amber-200 bg-amber-50"
            : "border-teal-200 bg-teal-50 sm:border-line sm:bg-surface"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {reminders.data && reminders.data.length === 0 ? (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-teal-700 sm:text-emerald-600" aria-hidden="true" />
            ) : (
              <Bell
                className={`h-4 w-4 shrink-0 ${overdueCount > 0 ? "text-rose-600" : "text-amber-700"}`}
                aria-hidden="true"
              />
            )}
            <h2
              className={`text-[13px] font-bold sm:text-sm sm:font-semibold ${
                reminders.data && reminders.data.length === 0
                  ? "text-teal-800 sm:text-ink"
                  : overdueCount > 0
                    ? "text-rose-700 sm:text-ink"
                    : "text-amber-700 sm:text-ink"
              }`}
            >
              {reminders.data && reminders.data.length === 0
                ? t("dashboard.allCaughtUp")
                : reminders.data && reminders.data.length > 0
                  ? `${t("dashboard.reminders")} (${reminders.data.length})`
                  : t("dashboard.reminders")}
            </h2>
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
            <ul className="mt-2 space-y-1.5 sm:mt-2.5 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 sm:space-y-0">
              {reminders.data.slice(0, 3).map((r) => (
                <li
                  key={`${r.childId}-${r.type}-${r.title}-${r.dueDate}`}
                  className="flex items-center justify-between gap-2 text-xs sm:justify-start sm:text-sm"
                >
                  <span className="min-w-0 truncate font-medium text-ink">
                    <span className="sm:hidden">
                      {r.childName}: {r.title}
                    </span>
                    <span className="hidden sm:inline">{r.title}</span>
                  </span>
                  <span className="sm:hidden">
                    <Badge variant={r.overdue ? "danger" : "warning"}>
                      {r.overdue ? t("common.overdue") : t("common.due")}
                    </Badge>
                  </span>
                  <span className="hidden text-xs text-ink-muted sm:inline">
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
        <div className="grid gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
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
          <div className="grid items-stretch gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
            {/* Primary Card 1: Growth overview */}
            <Card padding="none" className="flex flex-col justify-between gap-3 p-4 sm:gap-5 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 sm:h-10 sm:w-10">
                      <Activity className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <h2 className="truncate text-[15px] font-bold text-ink sm:text-base sm:font-semibold">
                      {t("dashboard.growthTitle")}
                    </h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {(growth.data?.data.latestWeight || growth.data?.data.latestHeight) && (
                      <span className="hidden sm:inline-flex">
                        <Badge variant={growthStatus.variant}>{growthStatus.label}</Badge>
                      </span>
                    )}
                    <Link
                      to={`/children/${id}/growth`}
                      className="text-xs font-semibold text-teal-700 sm:hidden"
                    >
                      {isId ? "Lihat" : "View"}
                    </Link>
                  </div>
                </div>

                {growth.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-14 w-full" />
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
                  <div className="space-y-2.5">
                    <div className="sm:hidden">
                      <Badge variant={growthStatus.variant}>{growthStatus.label}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="min-w-0 rounded-xl bg-surface-warm p-2.5 sm:p-3">
                        <p className="truncate text-[11px] font-medium text-ink-subtle sm:text-xs">
                          {t("dashboard.weight")}
                        </p>
                        <p className="mt-1 truncate text-[15px] font-bold tabular-nums text-ink sm:text-xl">
                          {growth.data.data.latestWeight?.value ?? "—"}
                          {growth.data.data.latestWeight && (
                            <span className="ml-0.5 text-[11px] font-normal text-ink-muted sm:text-xs">
                              kg
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl bg-surface-warm p-2.5 sm:p-3">
                        <p className="truncate text-[11px] font-medium text-ink-subtle sm:text-xs">
                          {t("dashboard.height")}
                        </p>
                        <p className="mt-1 truncate text-[15px] font-bold tabular-nums text-ink sm:text-xl">
                          {growth.data.data.latestHeight?.value ?? "—"}
                          {growth.data.data.latestHeight && (
                            <span className="ml-0.5 text-[11px] font-normal text-ink-muted sm:text-xs">
                              cm
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl bg-surface-warm p-2.5 sm:p-3">
                        <p className="truncate text-[11px] font-medium text-ink-subtle sm:text-xs">
                          {t("dashboard.totalRecords")}
                        </p>
                        <p className="mt-1 truncate text-[15px] font-bold tabular-nums text-ink sm:text-xl">
                          {growth.data.data.totalRecords}
                        </p>
                      </div>
                    </div>
                    {growth.data.data.lastMeasurementDate && (
                      <p className="hidden text-xs text-ink-subtle sm:block">
                        {t("dashboard.lastMeasured", {
                          date: new Date(growth.data.data.lastMeasurementDate).toLocaleDateString(),
                        })}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("dashboard.noGrowthRecords")}</p>
                )}
              </div>

              <Link
                to={`/children/${id}/growth`}
                className="hidden items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800 sm:inline-flex"
              >
                {t("dashboard.viewGrowth")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            {/* Primary Card 2: Vaccination records */}
            <Card padding="none" className="flex flex-col justify-between gap-3 p-4 sm:gap-5 sm:p-6">
              <div className="space-y-2.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:h-10 sm:w-10">
                      <Syringe className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <h2 className="truncate text-[15px] font-bold text-ink sm:text-base sm:font-semibold">
                      {t("dashboard.vaccinesTitle")}
                    </h2>
                  </div>
                  <Link
                    to={`/children/${id}/vaccinations`}
                    className="shrink-0 text-xs font-semibold text-teal-700 sm:hidden"
                  >
                    {isId ? "Kelola" : "Manage"}
                  </Link>
                </div>

                {vaccines.isPending ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-2 w-full" />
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
                  <div className="space-y-2.5 sm:space-y-3">
                    <p className="text-lg font-bold tabular-nums text-ink sm:text-3xl">
                      {vaccines.data.data.summary.completed}
                      <span className="ml-1.5 text-sm font-normal text-ink-muted">
                        {t("dashboard.dosesRecorded", { total: vaccines.data.data.summary.total })}
                      </span>
                    </p>
                    <ProgressBar
                      value={vaccines.data.data.summary.progressPercent}
                      label={t("common.recordingProgress")}
                      tone="emerald"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <VaccinationStatusBadge status={vaccines.data.data.nationalStatus} compact />
                    </div>
                    <p className="hidden text-xs text-ink-subtle sm:block">
                      {t("dashboard.recordingProgressNote")}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("dashboard.scheduleUnavailable")}</p>
                )}
              </div>

              <Link
                to={`/children/${id}/vaccinations`}
                className="hidden items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800 sm:inline-flex"
              >
                {t("dashboard.manageVaccinations")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            {/* Primary Card 3: Developmental milestones */}
            <Card
              padding="none"
              className="flex flex-col justify-between gap-3 p-4 sm:gap-5 sm:p-6 md:col-span-2 xl:col-span-1"
            >
              <div className="space-y-2.5 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 sm:h-10 sm:w-10">
                      <Sparkles className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                    <h2 className="truncate text-[15px] font-bold text-ink sm:text-base sm:font-semibold">
                      {t("dashboard.milestonesTitle")}
                    </h2>
                  </div>
                  <Link
                    to={`/children/${id}/milestones`}
                    className="shrink-0 text-xs font-semibold text-teal-700 sm:hidden"
                  >
                    {isId ? "Pantau" : "Track"}
                  </Link>
                </div>

                {milestones.isPending ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-2 w-full" />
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
                  <div className="space-y-2.5 sm:space-y-3">
                    <p className="text-lg font-bold tabular-nums text-ink sm:text-3xl">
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
                      tone="teal"
                    />
                    <p className="hidden text-xs text-ink-muted sm:block">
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
                className="hidden items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800 sm:inline-flex"
              >
                {t("dashboard.manageMilestones")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          </div>

          {/* Compact quick-action shortcut row (matches Flutter) */}
          <section aria-label={t("dashboard.quickActions")} className="space-y-2.5 sm:space-y-3">
            <h2 className="text-sm font-bold text-ink sm:text-xs sm:font-semibold sm:uppercase sm:tracking-wider sm:text-ink-subtle">
              {t("dashboard.quickActions")}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className={`${
                      action.mobile ? "inline-flex" : "hidden sm:inline-flex"
                    } items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800 sm:px-4 sm:py-2.5 sm:text-sm sm:font-medium`}
                  >
                    <Icon className="h-3.5 w-3.5 text-teal-700 sm:h-4 sm:w-4" aria-hidden="true" />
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
