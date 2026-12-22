import { Activity, ArrowLeft, LineChart, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { ConfirmationDialog } from "../../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../../components/ui/EmptyState";
import { GrowthSummaryCard } from "../../../../components/ui/GrowthSummaryCard";
import { Input } from "../../../../components/ui/Input";
import { Modal } from "../../../../components/ui/Modal";
import { CardSkeleton, Skeleton } from "../../../../components/ui/Skeleton";
import { useToast } from "../../../../components/ui/Toast";
import {
  createGrowthRecordApi,
  deleteGrowthRecordApi,
  getGrowthRecordsApi,
  updateGrowthRecordApi,
} from "../../../../features/growth/api";
import { useGrowthSummary } from "../../../../features/growth/hooks/useGrowthSummary";

interface GrowthRecordItem {
  id: string;
  type: string;
  value: string;
  unit: string;
  measurementDate: string;
  notes: string | null;
  zScore: string | null;
  percentile: string | null;
  statusColor: string | null;
}

const TABS = [
  { key: "weight", label: "Weight", unit: "kg" },
  { key: "height", label: "Height", unit: "cm" },
  { key: "head_circumference", label: "Head", unit: "cm" },
] as const;

function StatusDot({ color }: { color: string | null }) {
  if (!color) return null;
  const bg =
    color === "green" ? "bg-emerald-500" : color === "yellow" ? "bg-amber-500" : "bg-rose-500";
  return <span aria-hidden="true" className={`inline-block h-2 w-2 rounded-full ${bg}`} />;
}

export default function ChildGrowthPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<GrowthRecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("weight");
  const [showForm, setShowForm] = useState(searchParams.get("add") === "true");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<GrowthRecordItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GrowthRecordItem | null>(null);
  const [type, setType] = useState("weight");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0] ?? "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { summary, refetch: refetchSummary } = useGrowthSummary(childId);

  const fetchRecords = useCallback(() => {
    if (!childId) return;
    getGrowthRecordsApi(childId)
      .then((r) => setRecords(r.data))
      .catch(() => setError("Unable to load growth records"))
      .finally(() => setLoading(false));
  }, [childId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredRecords = records.filter((r) => r.type === activeTab);
  const currentTab = TABS.find((t) => t.key === activeTab) ?? TABS[0];

  const resetForm = (nextType = activeTab) => {
    setType(nextType);
    setValue("");
    setDate(new Date().toISOString().split("T")[0] ?? "");
    setNotes("");
    setError("");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId) return;
    setError("");
    setSaving(true);
    try {
      const unit = type === "weight" ? "kg" : "cm";
      await createGrowthRecordApi(childId, {
        type,
        value: Number(value),
        unit,
        measurementDate: date,
        notes: notes || null,
      });
      resetForm();
      setShowForm(false);
      showToast("Growth record saved.", "success");
      fetchRecords();
      refetchSummary();
    } catch {
      setError("Failed to add record");
      showToast("Failed to save growth record.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (record: GrowthRecordItem) => {
    setType(record.type);
    setValue(Number(record.value).toString());
    setDate(record.measurementDate.split("T")[0] ?? "");
    setNotes(record.notes || "");
    setEditingRecord(record);
    setShowEditModal(true);
    setError("");
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId || !editingRecord) return;
    setError("");
    setSaving(true);
    try {
      await updateGrowthRecordApi(childId, editingRecord.id, {
        value: Number(value),
        measurementDate: date,
        notes: notes || null,
      });
      setShowEditModal(false);
      setEditingRecord(null);
      showToast("Growth record updated.", "success");
      fetchRecords();
      refetchSummary();
    } catch {
      setError("Failed to update record");
      showToast("Failed to update growth record.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!childId || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGrowthRecordApi(childId, deleteTarget.id);
      setDeleteTarget(null);
      showToast("Growth record deleted.", "success");
      fetchRecords();
      refetchSummary();
    } catch {
      setError("Failed to delete record");
      showToast("Failed to delete growth record.", "error");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-4 w-28" />
        <CardSkeleton lines={2} />
        <CardSkeleton lines={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <button
        type="button"
        onClick={() => navigate(`/children/${childId}`)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to child
      </button>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Growth Tracking
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Growth Records
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/children/${childId}/growth/chart/wfa`}
            className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-teal-300 hover:bg-surface-warm"
          >
            <LineChart className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Chart
          </Link>
          <Button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
      </header>

      <GrowthSummaryCard
        latestWeight={summary.latestWeight}
        latestHeight={summary.latestHeight}
        lastMeasurementDate={summary.lastMeasurementDate}
        totalRecords={summary.totalRecords}
      />

      {/* Tabs */}
      <div className="flex rounded-xl border border-line bg-surface-warm p-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              resetForm(tab.key);
              setShowForm(false);
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.key
                ? "bg-surface text-teal-800 shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Records list */}
      {filteredRecords.length === 0 && !showForm ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title={`No ${currentTab.label.toLowerCase()} records yet`}
          description="Add your first measurement to start tracking WHO growth percentiles."
          action={
            <Button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Measurement
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-line">
            {filteredRecords.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-surface-warm/60 sm:px-6"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold tabular-nums text-ink">
                      {Number(r.value)}{" "}
                      <span className="text-sm font-normal text-ink-muted">{r.unit}</span>
                    </span>
                    <StatusDot color={r.statusColor} />
                    {r.percentile && (
                      <Badge variant="neutral">{Number(r.percentile)}th</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-subtle">
                    <span className="tabular-nums">{r.measurementDate.split("T")[0]}</span>
                    {r.notes && <span className="truncate">{r.notes}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(r)}
                    aria-label={`Edit ${Number(r.value)} ${r.unit}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-teal-50 hover:text-teal-700"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(r)}
                    aria-label={`Delete ${Number(r.value)} ${r.unit}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Add Modal */}
      {showForm && (
        <Modal
          title={`Add ${currentTab.label} Record`}
          description="Record a new measurement to update growth percentile tracking."
          busy={saving}
          onClose={() => setShowForm(false)}
        >
          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="gf-value"
                label={`Value (${activeTab === "weight" ? "kg" : "cm"})`}
                type="number"
                step="0.01"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <Input
                id="gf-date"
                label="Date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Input
              id="gf-notes"
              label="Notes (optional)"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && editingRecord && (
        <Modal
          title="Edit growth record"
          busy={saving}
          onClose={() => {
            setShowEditModal(false);
            setEditingRecord(null);
          }}
        >
          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <p className="text-sm font-medium text-ink">Type</p>
              <p className="mt-1 text-sm text-ink-muted">
                {type === "weight"
                  ? "Weight (kg)"
                  : type === "height"
                    ? "Height (cm)"
                    : "Head Circ. (cm)"}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="edit-val"
                label="Value"
                type="number"
                step="0.01"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <Input
                id="edit-date"
                label="Date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <Input
              id="edit-notes"
              label="Notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingRecord(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? "Saving..." : "Update"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!deleteTarget}
        title="Delete Growth Record"
        description={`Delete this ${deleteTarget?.type === "weight" ? "weight" : deleteTarget?.type === "height" ? "height" : "head circumference"} measurement of ${deleteTarget ? `${Number(deleteTarget.value)} ${deleteTarget.unit}` : ""}? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
