import { type Child, calculateAgeMonths } from "@golden-age/shared";
import {
  Activity,
  Archive,
  ArrowLeft,
  Blocks,
  ClipboardCheck,
  LineChart,
  Pencil,
  Sparkles,
  Stethoscope,
  Syringe,
  Utensils,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Input } from "../../../components/ui/Input";
import { Modal } from "../../../components/ui/Modal";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { StatusDot } from "../../../components/ui/StatusDot";
import { useToast } from "../../../components/ui/Toast";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { archiveChildApi, getChildApi, updateChildApi } from "../../../features/children/api";
import { useGrowthSummary } from "../../../features/growth/hooks/useGrowthSummary";

export default function ChildDetailPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [child, setChild] = useState<Child | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { summary: growthSnapshot } = useGrowthSummary(childId);

  const [name, setName] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [birthWeightG, setBirthWeightG] = useState("");
  const [birthLengthCm, setBirthLengthCm] = useState("");
  const [birthBloodType, setBirthBloodType] = useState("");
  const [birthNotes, setBirthNotes] = useState("");

  useEffect(() => {
    if (!childId) return;
    getChildApi(childId)
      .then((res) => {
        const c = res.data;
        setChild(c);
        setName(c.name);
        setGender(c.gender);
        const dob = c.dateOfBirth || "";
        setDateOfBirth(dob.split("T")[0] ?? "");
        setBirthWeightG(c.birthWeightG?.toString() || "");
        setBirthLengthCm(c.birthLengthCm?.toString() || "");
        setBirthBloodType(c.birthBloodType || "");
        setBirthNotes(c.birthNotes || "");
      })
      .catch(() => setError("Failed to load child"))
      .finally(() => setLoading(false));
  }, [childId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId) return;
    setError("");
    setSaving(true);
    try {
      const res = await updateChildApi(childId, {
        name,
        dateOfBirth,
        gender,
        birthWeightG: birthWeightG ? Number(birthWeightG) : null,
        birthLengthCm: birthLengthCm ? Number(birthLengthCm) : null,
        birthBloodType: birthBloodType || null,
        birthNotes: birthNotes || null,
      });
      setChild(res.data);
      setEditing(false);
      showToast("Profile updated.", "success");
    } catch (err) {
      const body = (
        err as { response?: { status: number; body?: { error?: { message?: string } } } }
      )?.response;
      const msg = body?.body?.error?.message || "Failed to update child";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!childId || !child) return;
    setArchiving(true);
    try {
      await archiveChildApi(childId);
      showToast(`${child.name} archived.`, "success");
      navigate("/children");
    } catch {
      setError("Failed to archive child");
      showToast("Failed to archive child.", "error");
    } finally {
      setArchiving(false);
      setConfirmArchive(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-4 w-28" />
        <CardSkeleton lines={3} />
        <CardSkeleton lines={2} />
      </div>
    );
  }

  if (!child) {
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-8">
        <EmptyState
          title="Child not found"
          action={
            <Button onClick={() => navigate("/children")}>Back to children</Button>
          }
        />
      </div>
    );
  }

  const ageMonths = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));

  const trackingLinks = [
    { label: "Growth Records", to: `/children/${childId}/growth`, icon: Activity },
    { label: "WHO Chart", to: `/children/${childId}/growth/chart/wfa`, icon: LineChart },
    { label: "Imunisasi", to: `/children/${childId}/vaccinations`, icon: Syringe },
    { label: "Milestone", to: `/children/${childId}/milestones`, icon: Sparkles },
    { label: "Play & Learn", to: `/children/${childId}/play`, icon: Blocks },
    { label: "Skrining KPSP", to: `/children/${childId}/kpsp`, icon: ClipboardCheck },
    { label: "Nutrisi & MPASI", to: `/children/${childId}/nutrition`, icon: Utensils },
    { label: "Riwayat Medis", to: `/children/${childId}/medical`, icon: Stethoscope },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <button
        type="button"
        onClick={() => navigate("/children")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to children
      </button>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Hero profile card */}
      <Card className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-xl font-bold text-teal-800">
              {child.photoUrl ? (
                <img
                  src={child.photoUrl}
                  alt={child.name}
                  className="h-16 w-16 object-cover"
                />
              ) : (
                child.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink">{child.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="teal">{child.gender === "male" ? "Boy" : "Girl"}</Badge>
                <span className="text-xs text-ink-muted tabular-nums">
                  {ageMonths} months old &middot; {new Date(child.dateOfBirth).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Profile
            </Button>
            {(!user || !child.parentId || child.parentId === user.id) && (
              <Button variant="danger" size="sm" onClick={() => setConfirmArchive(true)}>
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                Archive
              </Button>
            )}
          </div>
        </div>

        {(child.birthWeightG || child.birthLengthCm || child.birthBloodType || child.birthNotes) && (
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
            {child.birthWeightG && (
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Birth Weight</p>
                <p className="mt-1 text-base font-bold tabular-nums text-ink">
                  {child.birthWeightG} <span className="text-xs font-normal text-ink-muted">g</span>
                </p>
              </div>
            )}
            {child.birthLengthCm && (
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Birth Length</p>
                <p className="mt-1 text-base font-bold tabular-nums text-ink">
                  {child.birthLengthCm}{" "}
                  <span className="text-xs font-normal text-ink-muted">cm</span>
                </p>
              </div>
            )}
            {child.birthBloodType && (
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Blood Type</p>
                <p className="mt-1 text-base font-bold text-ink">{child.birthBloodType}</p>
              </div>
            )}
            {child.birthNotes && (
              <div className="rounded-xl bg-surface-warm p-3 sm:col-span-3">
                <p className="text-xs font-medium text-ink-subtle">Birth Notes</p>
                <p className="mt-1 text-sm text-ink-muted">{child.birthNotes}</p>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Growth snapshot + links */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Growth Tracking</h2>
          <Link
            to={`/children/${childId}/growth?add=true`}
            className="inline-flex items-center rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Add Measurement
          </Link>
        </div>

        {growthSnapshot.totalRecords > 0 ? (
          <div className="flex flex-wrap items-center gap-4 text-sm">
            {growthSnapshot.latestWeight && (
              <span className="inline-flex items-center gap-2 rounded-xl bg-surface-warm px-3 py-2 font-semibold tabular-nums text-ink">
                {growthSnapshot.latestWeight.value} kg
                <StatusDot
                  color={growthSnapshot.latestWeight.statusColor as "green" | "yellow" | "red" | null}
                />
                <span className="text-xs font-normal text-ink-subtle">Weight</span>
              </span>
            )}
            {growthSnapshot.latestHeight && (
              <span className="inline-flex items-center gap-2 rounded-xl bg-surface-warm px-3 py-2 font-semibold tabular-nums text-ink">
                {growthSnapshot.latestHeight.value} cm
                <StatusDot
                  color={growthSnapshot.latestHeight.statusColor as "green" | "yellow" | "red" | null}
                />
                <span className="text-xs font-normal text-ink-subtle">Height</span>
              </span>
            )}
            {growthSnapshot.lastMeasurementDate && (
              <span className="text-xs text-ink-subtle">
                Last measured: {new Date(growthSnapshot.lastMeasurementDate).toLocaleDateString()} &middot;{" "}
                {growthSnapshot.totalRecords} records
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            Start tracking your child&apos;s growth by adding the first measurement.
          </p>
        )}
      </Card>

      {/* Care modules */}
      <section aria-label="Care records" className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
          Care &amp; Development
        </h2>
        <div className="flex flex-wrap gap-2">
          {trackingLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
              >
                <Icon className="h-4 w-4 text-teal-700" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </section>

      {editing && (
        <Modal title="Edit child" busy={saving} onClose={() => setEditing(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <p role="alert" className="text-sm font-medium text-rose-600">
                {error}
              </p>
            )}
            <Input
              id="edit-name"
              label="Full Name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="edit-gender" className="block text-sm font-medium text-ink">
                  Gender
                </label>
                <select
                  id="edit-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "male" | "female")}
                  className="block w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                >
                  <option value="male">Boy</option>
                  <option value="female">Girl</option>
                </select>
              </div>
              <Input
                id="edit-dob"
                label="Date of Birth"
                type="date"
                required
                max={new Date().toISOString().split("T")[0]}
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                id="edit-weight"
                label="Birth Weight (g)"
                type="number"
                min={500}
                max={8000}
                value={birthWeightG}
                onChange={(e) => setBirthWeightG(e.target.value)}
              />
              <Input
                id="edit-length"
                label="Birth Length (cm)"
                type="number"
                min={20}
                max={70}
                step={0.1}
                value={birthLengthCm}
                onChange={(e) => setBirthLengthCm(e.target.value)}
              />
              <Input
                id="edit-blood"
                label="Blood Type"
                type="text"
                maxLength={5}
                value={birthBloodType}
                onChange={(e) => setBirthBloodType(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="edit-notes" className="block text-sm font-medium text-ink">
                Birth Notes
              </label>
              <textarea
                id="edit-notes"
                rows={3}
                maxLength={1000}
                value={birthNotes}
                onChange={(e) => setBirthNotes(e.target.value)}
                className="block w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmationDialog
        open={confirmArchive}
        title={`Archive ${child.name}?`}
        description="You can restore this child profile later if needed."
        confirmLabel="Archive"
        variant="danger"
        loading={archiving}
        onCancel={() => {
          if (!archiving) setConfirmArchive(false);
        }}
        onConfirm={handleArchiveConfirm}
      />
    </div>
  );
}
