import type { MilestonesOverview, VaccinationOverview } from "@golden-age/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useSelectedChild } from "../../components/layout/ChildContext";
import { ChildSelector } from "../../components/ui/ChildSelector";
import { GrowthSummaryCard } from "../../components/ui/GrowthSummaryCard";
import { Card, VaccinationProgress } from "../../components/ui/VaccinationPrimitives";
import { VaccinationStatusBadge } from "../../components/ui/VaccinationStatusBadge";
import { getGrowthSummaryApi } from "../../features/growth/api";
import { getRemindersApi } from "../../features/notifications/api";
import { apiClient } from "../../lib/api-client";
export default function DashboardPage() {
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
  return (
    <div className="mx-auto max-w-6xl space-y-8 p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">YOUR FAMILY AT A GLANCE</p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">A little progress, every day.</h1>
          <p className="mt-2 text-gray-500">Stay close to your child’s growth and care.</p>
        </div>
        <Link to="/children/new" className="rounded-xl bg-teal-600 px-4 py-2 text-white">
          + Add Child
        </Link>
      </header>
      <ChildSelector />
      <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Reminders</h2>
          {reminders.data && reminders.data.length > 0 && (
            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-600">
              {reminders.data.filter((r) => r.overdue).length} overdue
            </span>
          )}
        </div>
        {reminders.isPending ? (
          <p className="mt-2 text-sm text-gray-500">Loading reminders…</p>
        ) : reminders.isError ? (
          <button
            type="button"
            onClick={() => void reminders.refetch()}
            className="mt-2 text-sm text-teal-600 hover:text-teal-700"
          >
            Unable to load reminders. Retry
          </button>
        ) : !reminders.data?.length ? (
          <p className="mt-2 text-sm text-gray-500">You&apos;re all caught up 🎉</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {reminders.data.map((r) => (
              <li
                key={`${r.childId}-${r.type}-${r.title}-${r.dueDate}`}
                className="flex items-start gap-2 text-sm"
              >
                <span
                  className={`mt-1 inline-block h-2 w-2 shrink-0 rounded-full ${
                    r.overdue ? "bg-red-500" : "bg-amber-400"
                  }`}
                />
                <div>
                  <span className="font-medium text-gray-700">{r.title}</span>
                  <span className="text-gray-500">
                    {" "}
                    · {r.childName} · {r.overdue ? "overdue" : "due"} {r.dueDate}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {loading ? (
        <p>Loading…</p>
      ) : error ? (
        <button type="button" onClick={() => void retry()}>
          Unable to load children. Retry
        </button>
      ) : !selected ? (
        <Card>
          <h2>Add your first child</h2>
          <Link to="/children/new">Create a child profile to start tracking</Link>
        </Card>
      ) : (
        <div className="grid items-start gap-8 xl:grid-cols-2">
          <Card>
            <h2 className="text-lg font-semibold">Growth overview</h2>
            {growth.isPending ? (
              <p>Loading measurements…</p>
            ) : growth.isError ? (
              <button type="button" onClick={() => void growth.refetch()}>
                Unable to load growth. Retry
              </button>
            ) : growth.data?.data.latestWeight || growth.data?.data.latestHeight ? (
              <GrowthSummaryCard {...growth.data.data} />
            ) : (
              <p className="text-gray-500">No growth records yet</p>
            )}
            <Link className="block text-teal-700" to={`/children/${id}/growth`}>
              View growth →
            </Link>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">Vaccination records</h2>
            {vaccines.isPending ? (
              <p>Loading vaccinations…</p>
            ) : vaccines.isError ? (
              <button type="button" onClick={() => void vaccines.refetch()}>
                Unable to load vaccinations. Retry
              </button>
            ) : vaccines.data?.data.available ? (
              <>
                <p className="text-3xl font-semibold text-teal-800">
                  {vaccines.data.data.summary.completed}
                  <span className="text-base text-gray-500">
                    {" "}
                    / {vaccines.data.data.summary.total} doses recorded
                  </span>
                </p>
                <VaccinationProgress value={vaccines.data.data.summary.progressPercent} />
                <VaccinationStatusBadge status={vaccines.data.data.nationalStatus} compact />
                <p className="text-sm text-gray-500">Recording progress includes future doses.</p>
              </>
            ) : (
              <p>Schedule unavailable for this country.</p>
            )}
            <Link className="block text-teal-700" to={`/children/${id}/vaccinations`}>
              Manage vaccinations →
            </Link>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">Developmental milestones</h2>
            {milestones.isPending ? (
              <p>Loading milestones…</p>
            ) : milestones.isError ? (
              <button type="button" onClick={() => void milestones.refetch()}>
                Unable to load milestones. Retry
              </button>
            ) : milestones.data?.data ? (
              <>
                <p className="text-3xl font-semibold text-teal-800">
                  {milestones.data.data.summary.totalAchieved}
                  <span className="text-base text-gray-500">
                    {" "}
                    / {milestones.data.data.summary.totalMilestones} milestones achieved
                  </span>
                </p>
                <VaccinationProgress value={milestones.data.data.summary.overallPercentage} />
                <p className="text-sm text-gray-500">
                  Current age range:{" "}
                  <span className="font-semibold text-teal-700">
                    {milestones.data.data.ageGroups.find((g) => g.isCurrentAge)?.label ?? ""}
                  </span>
                </p>
              </>
            ) : (
              <p>No milestone data available.</p>
            )}
            <Link className="block text-teal-700" to={`/children/${id}/milestones`}>
              Manage milestones →
            </Link>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">Quick actions</h2>
            <div className="flex flex-wrap gap-8 text-teal-700">
              <Link to={`/children/${id}`}>Child profile →</Link>
              <Link to={`/children/${id}/growth?add=true`}>Record growth →</Link>
              <Link to={`/children/${id}/vaccinations`}>Record vaccination →</Link>
              <Link to={`/children/${id}/milestones`}>Track milestones →</Link>
              <Link to={`/children/${id}/nutrition`}>Track nutrition →</Link>
              <Link to={`/children/${id}/medical`}>Medical history →</Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
