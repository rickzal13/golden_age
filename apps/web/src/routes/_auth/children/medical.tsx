import {
  ALLERGY_STATUS_LABELS,
  type CreateMedicalRecordInput,
  MEDICAL_SEVERITY_LABELS,
  MEDICAL_TYPE_LABELS,
  type MedicalHistoryOverview,
  type MedicalRecordItem,
  type MedicalRecordType,
  medicalRecordTypes,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Pencil,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { MedicalRecordForm } from "../../../components/ui/MedicalRecordForm";
import { Modal } from "../../../components/ui/Modal";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { apiClient } from "../../../lib/api-client";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const SEVERITY_VARIANT: Record<MedicalRecordItem["severity"], "success" | "warning" | "danger"> = {
  mild: "success",
  moderate: "warning",
  severe: "danger",
};

export default function MedicalPage() {
  const { childId } = useParams<{ childId: string }>();
  const client = useQueryClient();

  const today = todayJakarta();
  const [filterType, setFilterType] = useState<MedicalRecordType | "all">("all");
  const [editing, setEditing] = useState<MedicalRecordItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedicalRecordItem | null>(null);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [formKey, setFormKey] = useState(0);

  const queryKey = ["medical", childId];

  const childQuery = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });

  const medicalQuery = useQuery({
    queryKey,
    queryFn: () =>
      apiClient.get(`api/v1/children/${childId}/medical`).json<{ data: MedicalHistoryOverview }>(),
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateMedicalRecordInput) =>
      apiClient
        .post(`api/v1/children/${childId}/medical`, { json: input })
        .json<{ data: MedicalHistoryOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setFormKey((prev) => prev + 1);
      setErrorMsg("");
      setFeedback("Catatan riwayat medis berhasil disimpan.");
    },
    onError: () => {
      setFeedback("");
      setErrorMsg("Gagal menyimpan catatan medis. Periksa tanggal dan input Anda.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ recordId, input }: { recordId: string; input: CreateMedicalRecordInput }) =>
      apiClient
        .patch(`api/v1/children/${childId}/medical/${recordId}`, { json: input })
        .json<{ data: MedicalHistoryOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setEditing(null);
      setErrorMsg("");
      setFeedback("Catatan riwayat medis berhasil diperbarui.");
    },
    onError: () => {
      setFeedback("");
      setErrorMsg("Gagal memperbarui catatan medis.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (recordId: string) =>
      apiClient
        .delete(`api/v1/children/${childId}/medical/${recordId}`)
        .json<{ data: MedicalHistoryOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setDeleteTarget(null);
      setErrorMsg("");
      setFeedback("Catatan riwayat medis berhasil dihapus.");
    },
    onError: () => {
      setDeleteTarget(null);
      setErrorMsg("Gagal menghapus catatan medis.");
    },
  });

  const child = childQuery.data?.data;
  const data = medicalQuery.data?.data;
  const visibleRecords = data
    ? filterType === "all"
      ? data.records
      : data.records.filter((r) => r.recordType === filterType)
    : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to={`/children/${childId}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke profil anak
      </Link>

      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Catatan Kesehatan
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Riwayat Medis — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-ink-muted">
            Usia anak: <span className="font-semibold text-ink">{data.childAgeMonths} bulan</span>
          </p>
        )}
      </header>

      {feedback && (
        <output className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </output>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </p>
      )}

      {(medicalQuery.isPending || childQuery.isPending) && (
        <div className="space-y-6">
          <CardSkeleton lines={3} />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      )}

      {(medicalQuery.isError || childQuery.isError) && (
        <EmptyState
          title="Data riwayat medis gagal dimuat."
          action={
            <Button
              onClick={() => {
                void medicalQuery.refetch();
                void childQuery.refetch();
              }}
            >
              Coba lagi
            </Button>
          }
        />
      )}

      {data && (
        <>
          {/* Card 1: Ringkasan Medis & Alergi Aktif */}
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-ink">
              Ringkasan Kesehatan &amp; Alergi
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Total Catatan</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {data.summary.totalRecords}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50/70 p-3">
                <p className="text-xs font-medium text-rose-700">Alergi Aktif</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-rose-700">
                  {data.summary.activeAllergiesCount}
                </p>
              </div>
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Kunjungan Medis</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {data.summary.visitsCount}
                </p>
              </div>
            </div>

            {data.activeAllergies.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Alergi Medis Aktif Tercatat
                </p>
                <ul className="space-y-1 text-xs text-rose-700">
                  {data.activeAllergies.map((allergy) => (
                    <li key={allergy.id}>
                      <span className="font-semibold">{allergy.title}</span>
                      {allergy.symptoms ? ` — ${allergy.symptoms}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Belum ada alergi medis aktif yang tercatat.
              </p>
            )}

            {data.summary.upcomingFollowUp && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-700">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  <span className="font-semibold">Jadwal Kontrol Terdekat:</span>{" "}
                  {data.summary.upcomingFollowUp.followUpDate} —{" "}
                  {data.summary.upcomingFollowUp.title}
                  {data.summary.upcomingFollowUp.facilityName
                    ? ` (${data.summary.upcomingFollowUp.facilityName})`
                    : ""}
                </p>
              </div>
            )}
          </Card>

          {/* Card 2: Tambah Catatan Medis */}
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-ink">Tambah Catatan Medis</h2>
            <MedicalRecordForm
              key={formKey}
              defaultDate={today}
              minDate={child?.dateOfBirth}
              maxDate={today}
              busy={createMutation.isPending}
              submitLabel="Simpan Catatan Medis"
              onSubmit={(input) => createMutation.mutate(input)}
            />
          </Card>

          {/* Card 3: Garis Waktu Riwayat Medis */}
          <Card className="space-y-4">
            <div className="space-y-3 border-b border-line pb-4">
              <h2 className="text-base font-semibold text-ink">
                Garis Waktu Riwayat ({visibleRecords.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterType("all")}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filterType === "all"
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-line bg-surface-warm text-ink-muted hover:text-ink"
                  }`}
                >
                  Semua
                </button>
                {medicalRecordTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFilterType(type)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filterType === type
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                        : "border-line bg-surface-warm text-ink-muted hover:text-ink"
                    }`}
                  >
                    {MEDICAL_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            {visibleRecords.length === 0 ? (
              <EmptyState
                icon={<Stethoscope className="h-5 w-5" />}
                title="Belum ada catatan medis pada kategori yang dipilih."
              />
            ) : (
              <div className="space-y-3">
                {visibleRecords.map((item) => (
                  <article
                    key={item.id}
                    className="space-y-2 rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="teal">{MEDICAL_TYPE_LABELS[item.recordType]}</Badge>
                        <Badge variant={SEVERITY_VARIANT[item.severity]}>
                          {MEDICAL_SEVERITY_LABELS[item.severity]}
                        </Badge>
                        {item.allergyStatus && (
                          <Badge variant="neutral">
                            {ALLERGY_STATUS_LABELS[item.allergyStatus]}
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-ink-subtle tabular-nums">
                        {item.recordDate}
                        {item.endDate ? ` s/d ${item.endDate}` : ""}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-ink">{item.title}</h3>

                    {item.symptoms && (
                      <p className="text-xs text-ink-muted">
                        <span className="font-semibold text-ink">Gejala:</span> {item.symptoms}
                      </p>
                    )}
                    {item.diagnosis && (
                      <p className="text-xs text-ink-muted">
                        <span className="font-semibold text-ink">Diagnosis:</span> {item.diagnosis}
                      </p>
                    )}
                    {item.treatment && (
                      <p className="text-xs text-ink-muted">
                        <span className="font-semibold text-ink">Obat / Tindakan:</span>{" "}
                        {item.treatment}
                      </p>
                    )}
                    {(item.doctorName || item.facilityName) && (
                      <p className="text-xs text-ink-subtle">
                        {[item.doctorName, item.facilityName].filter(Boolean).join(" • ")}
                      </p>
                    )}
                    {item.followUpDate && (
                      <p className="text-xs font-semibold text-teal-700 tabular-nums">
                        Kontrol ulang: {item.followUpDate}
                      </p>
                    )}
                    {item.notes && (
                      <p className="text-xs italic text-ink-muted">&ldquo;{item.notes}&rdquo;</p>
                    )}

                    <div className="flex gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {editing && (
        <Modal
          title="Edit Catatan Medis"
          busy={updateMutation.isPending}
          onClose={() => {
            if (!updateMutation.isPending) setEditing(null);
          }}
        >
          <MedicalRecordForm
            defaultDate={editing.recordDate}
            minDate={child?.dateOfBirth}
            maxDate={today}
            initial={editing}
            busy={updateMutation.isPending}
            submitLabel="Perbarui"
            onCancel={() => setEditing(null)}
            onSubmit={(input) => updateMutation.mutate({ recordId: editing.id, input })}
          />
        </Modal>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Hapus catatan medis?"
        description="Catatan riwayat medis yang dipilih akan dihapus permanen."
        confirmLabel="Hapus"
        variant="danger"
        loading={deleteMutation.isPending}
        onCancel={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
