import { type Child, calculateAgeMonths } from "@golden-age/shared";
import { Archive, ArrowRight, Baby, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { useToast } from "../../../components/ui/Toast";
import { archiveChildApi, getChildrenApi } from "../../../features/children/api";

export default function ChildrenListPage() {
  const { showToast } = useToast();
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [archiveTarget, setArchiveTarget] = useState<Child | null>(null);
  const [archiving, setArchiving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getChildrenApi()
      .then((res) => setChildren(res.data))
      .catch(() => setError("Failed to load children"))
      .finally(() => setLoading(false));
  }, []);

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await archiveChildApi(archiveTarget.id);
      setChildren((prev) => prev.filter((c) => c.id !== archiveTarget.id));
      showToast(`${archiveTarget.name} archived.`, "success");
      setArchiveTarget(null);
    } catch {
      setError("Failed to archive child");
      showToast("Failed to archive child.", "error");
    } finally {
      setArchiving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-8 w-40" />
        <div className="grid gap-4 sm:grid-cols-2">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Family Profiles
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            My Children
          </h1>
        </div>
        <Link
          to="/children/new"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Child
        </Link>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {children.length === 0 ? (
        <EmptyState
          icon={<Baby className="h-6 w-6" />}
          title="No children added yet"
          description="Create a child profile to begin tracking growth, milestones, and vaccinations."
          action={
            <Link
              to="/children/new"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first child
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {children.map((child) => {
            const months = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));
            return (
              <Card key={child.id} className="flex flex-col justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-base font-bold text-teal-800">
                    {child.photoUrl ? (
                      <img
                        src={child.photoUrl}
                        alt={child.name}
                        className="h-12 w-12 object-cover"
                      />
                    ) : (
                      child.name.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-ink">{child.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">{child.gender === "male" ? "Boy" : "Girl"}</Badge>
                      <span className="text-xs text-ink-subtle tabular-nums">
                        {months} mo &middot; {new Date(child.dateOfBirth).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/children/${child.id}`)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
                  >
                    View profile
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(child)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-subtle transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    Archive
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        open={!!archiveTarget}
        title={`Archive ${archiveTarget?.name ?? "child"}?`}
        description="You can restore this child profile later if needed."
        confirmLabel="Archive"
        variant="danger"
        loading={archiving}
        onCancel={() => {
          if (!archiving) setArchiveTarget(null);
        }}
        onConfirm={handleArchiveConfirm}
      />
    </div>
  );
}
