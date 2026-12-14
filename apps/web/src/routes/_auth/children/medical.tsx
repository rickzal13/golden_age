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
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { MedicalRecordForm } from "../../../components/ui/MedicalRecordForm";
import { Button, Card, Modal } from "../../../components/ui/VaccinationPrimitives";
import { apiClient } from "../../../lib/api-client";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const SEVERITY_BADGE: Record<MedicalRecordItem["severity"], string> = {
  mild: "bg-emerald-50 text-emerald-700",
  moderate: "bg-amber-50 text-amber-800",
  severe: "bg-rose-50 text-rose-700",
};

export default function MedicalPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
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
    <div className="mx-auto max-w-2xl space-y-6 p-4">
      <ChildSelector onChange={(id) => navigate(`/children/${id}/medical`)} />

      <header className="space-y-1">
        <Link
          to={`/children/${childId}`}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          &larr; Kembali ke profil anak
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          Riwayat Medis — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-gray-600">
            Usia anak:{" "}
            <span className="font-semibold text-gray-900">{data.childAgeMonths} bulan</span>
          </p>
        )}
      </header>

      {feedback && (
        <output className="block rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">
          {feedback}
        </output>
      )}
      {errorMsg && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </p>
      )}

      {(medicalQuery.isPending || childQuery.isPending) && (
        <p className="text-sm text-gray-500">Memuat riwayat medis anak…</p>
      )}

      {(medicalQuery.isError || childQuery.isError) && (
        <Card>
          <p role="alert" className="text-sm text-rose-600">
            Data riwayat medis gagal dimuat.
          </p>
          <Button
            onClick={() => {
              void medicalQuery.refetch();
              void childQuery.refetch();
            }}
          >
            Coba lagi
          </Button>
        </Card>
      )}

      {data && (
        <>
          {/* Card 1: Ringkasan Medis & Alergi Aktif */}
          <Card>
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-gray-900">
                Ringkasan Kesehatan &amp; Alergi
              </h2>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">Total Catatan</p>
                  <p className="text-xl font-bold text-teal-800">{data.summary.totalRecords}</p>
                </div>
                <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                  <p className="text-xs text-gray-500">Alergi Aktif</p>
                  <p className="text-xl font-bold text-rose-700">
                    {data.summary.activeAllergiesCount}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">Kunjungan Medis</p>
                  <p className="text-xl font-bold text-teal-800">{data.summary.visitsCount}</p>
                </div>
              </div>

              {data.activeAllergies.length > 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2">
                  <p className="text-xs font-semibold text-rose-800">
                    ⚠ Alergi Medis Aktif Tercatat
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
                <p className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-xs font-medium text-emerald-800">
                  ✓ Belum ada alergi medis aktif yang tercatat.
                </p>
              )}

              {data.summary.upcomingFollowUp && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <span className="font-semibold">Jadwal Kontrol Terdekat:</span>{" "}
                  {data.summary.upcomingFollowUp.followUpDate} —{" "}
                  {data.summary.upcomingFollowUp.title}
                  {data.summary.upcomingFollowUp.facilityName
                    ? ` (${data.summary.upcomingFollowUp.facilityName})`
                    : ""}
                </div>
              )}
            </div>
          </Card>

          {/* Card 2: Catat Riwayat Medis Baru */}
          <Card>
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-gray-900">Tambah Catatan Medis</h2>
              <MedicalRecordForm
                key={formKey}
                defaultDate={today}
                minDate={child?.dateOfBirth}
                maxDate={today}
                busy={createMutation.isPending}
                submitLabel="Simpan Catatan Medis"
                onSubmit={(input) => createMutation.mutate(input)}
              />
            </div>
          </Card>

          {/* Card 3: Garis Waktu Riwayat Medis */}
          <Card>
            <div className="space-y-4">
              <div className="space-y-3 border-b border-gray-100 pb-3">
                <h2 className="text-base font-semibold text-gray-900">
                  Garis Waktu Riwayat ({visibleRecords.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterType("all")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filterType === "all"
                        ? "bg-teal-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    Semua
                  </button>
                  {medicalRecordTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFilterType(type)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        filterType === type
                          ? "bg-teal-600 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {MEDICAL_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
              </div>

              {visibleRecords.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Belum ada catatan medis pada kategori yang dipilih.
                </p>
              ) : (
                <div className="space-y-3">
                  {visibleRecords.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-gray-200 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                            {MEDICAL_TYPE_LABELS[item.recordType]}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              SEVERITY_BADGE[item.severity]
                            }`}
                          >
                            {MEDICAL_SEVERITY_LABELS[item.severity]}
                          </span>
                          {item.allergyStatus && (
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                              {ALLERGY_STATUS_LABELS[item.allergyStatus]}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {item.recordDate}
                          {item.endDate ? ` s/d ${item.endDate}` : ""}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-gray-900">{item.title}</h3>

                      {item.symptoms && (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold">Gejala:</span> {item.symptoms}
                        </p>
                      )}
                      {item.diagnosis && (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold">Diagnosis:</span> {item.diagnosis}
                        </p>
                      )}
                      {item.treatment && (
                        <p className="text-xs text-gray-600">
                          <span className="font-semibold">Obat / Tindakan:</span> {item.treatment}
                        </p>
                      )}
                      {(item.doctorName || item.facilityName) && (
                        <p className="text-xs text-gray-500">
                          {[item.doctorName, item.facilityName].filter(Boolean).join(" • ")}
                        </p>
                      )}
                      {item.followUpDate && (
                        <p className="text-xs font-medium text-teal-700">
                          Kontrol ulang: {item.followUpDate}
                        </p>
                      )}
                      {item.notes && (
                        <p className="text-xs italic text-gray-600">&ldquo;{item.notes}&rdquo;</p>
                      )}

                      <div className="flex gap-4 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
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
