import type {
  AefiInput,
  VaccinationDose,
  VaccinationInput,
  VaccinationOverview,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Printer,
  Syringe,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { AefiModal } from "../../../components/ui/AefiModal";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Input } from "../../../components/ui/Input";
import { Modal } from "../../../components/ui/Modal";
import { PrintVaccinationCard } from "../../../components/ui/PrintVaccinationCard";
import { ProgressBar } from "../../../components/ui/ProgressBar";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { useToast } from "../../../components/ui/Toast";
import { VaccinationStatusBadge } from "../../../components/ui/VaccinationStatusBadge";
import { apiClient } from "../../../lib/api-client";

const VACCINE_DESCRIPTIONS: Record<string, string> = {
  "Hepatitis B": "Hepatitis B — dosis lahir (diberikan dalam 24 jam pertama)",
  BCG: "Bacillus Calmette-Guérin — perlindungan terhadap tuberkulosis (TBC) berat",
  "b-OPV": "Polio Oral Bivalen — melindungi dari virus polio tipe 1 dan 3",
  IPV: "Inactivated Polio Vaccine — melengkapi perlindungan polio (suntikan)",
  "DPT-HB-Hib": "Difteri, Pertusis, Tetanus, Hepatitis B, Haemophilus influenzae tipe b",
  PCV: "Pneumococcal Conjugate Vaccine — melindungi dari infeksi pneumokokus (radang paru)",
  Rotavirus: "Rotavirus Vaccine — mencegah diare berat akibat rotavirus",
  Influenza: "Influenza — mencegah flu, diberikan tahunan (2 dosis awal untuk anak <9 tahun)",
  "MR/MMR": "Campak, Rubela (dan Gondongan bila MMR) — dosis pertama",
  MMR: "Measles, Mumps, Rubella — penguat campak/gondongan/rubela",
  JE: "Japanese Encephalitis — mencegah radang otak akibat virus JE (daerah endemis)",
  Varicella: "Varicella — mencegah cacar air (varisela)",
  "Hepatitis A": "Hepatitis A — mencegah hepatitis A",
};

const SYMPTOM_LABELS: Record<string, string> = {
  fever: "Demam",
  swelling_redness: "Bengkak/kemerahan",
  excessive_crying: "Menangis berlebihan",
  vomiting_diarrhea: "Muntah/diare",
  skin_rash: "Ruam kulit",
  drowsiness: "Mengantuk/lemas",
  other: "Lainnya",
};

export default function VaccinationsPage() {
  const { childId } = useParams();
  const client = useQueryClient();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<VaccinationDose | null>(null);
  const [reset, setReset] = useState<VaccinationDose | null>(null);
  const [aefiTarget, setAefiTarget] = useState<VaccinationDose | null>(null);
  const [showPrint, setShowPrint] = useState(false);

  const key = ["vaccinations", childId];
  const child = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}/vaccinations`)
        .json<{ data: VaccinationOverview }>(),
  });
  const mutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: VaccinationInput }) =>
      apiClient.patch(`api/v1/children/${childId}/vaccinations/${id}`, { json: input }).json(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      setEditing(null);
      setReset(null);
      showToast("Catatan imunisasi berhasil disimpan.", "success");
    },
    onError: () => {
      showToast("Catatan gagal disimpan. Periksa tanggal dan coba lagi.", "error");
    },
  });
  const aefiMutation = useMutation({
    mutationFn: ({ recordId, input }: { recordId: string; input: AefiInput }) =>
      apiClient
        .post(`api/v1/children/${childId}/vaccinations/${recordId}/aefi`, { json: input })
        .json(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      setAefiTarget(null);
      showToast("Catatan KIPI berhasil disimpan.", "success");
    },
    onError: () => {
      showToast("Gagal menyimpan catatan KIPI.", "error");
    },
  });
  const aefiDeleteMutation = useMutation({
    mutationFn: (recordId: string) =>
      apiClient.delete(`api/v1/children/${childId}/vaccinations/${recordId}/aefi`).json(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      setAefiTarget(null);
      showToast("Catatan KIPI berhasil dihapus.", "success");
    },
    onError: () => {
      showToast("Gagal menghapus catatan KIPI.", "error");
    },
  });

  const data = query.data?.data;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        to={`/children/${childId}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke profil anak
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Imunisasi Anak
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Imunisasi — {child.data?.data.name ?? "Memuat anak…"}
          </h1>
        </div>
        {data?.available && (
          <Button variant="outline" onClick={() => setShowPrint(true)}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak Kartu
          </Button>
        )}
      </header>

      {(query.isPending || child.isPending) && (
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <CardSkeleton lines={3} />
          <CardSkeleton lines={4} />
        </div>
      )}

      {(query.isError || child.isError) && (
        <EmptyState
          title="Data gagal dimuat."
          action={
            <Button
              onClick={() => {
                void query.refetch();
                void child.refetch();
              }}
            >
              Coba lagi
            </Button>
          }
        />
      )}

      {data && !data.available && (
        <EmptyState
          icon={<Syringe className="h-6 w-6" />}
          title="Jadwal untuk negara anak belum tersedia."
        />
      )}

      {data?.available && (
        <>
          {/* Summary cards: max 2 summary blocks + timeline */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="space-y-4">
              <h2 className="text-base font-semibold text-ink">Status Imunisasi (IDAI)</h2>
              <VaccinationStatusBadge status={data.nationalStatus} />
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">Progres pencatatan</h2>
                <Badge variant="teal">{data.summary.progressPercent}%</Badge>
              </div>
              <p className="text-3xl font-bold tabular-nums text-ink">
                {data.summary.completed}
                <span className="ml-1.5 text-sm font-normal text-ink-muted">
                  / {data.summary.total} dosis
                </span>
              </p>
              <ProgressBar
                value={data.summary.progressPercent}
                label="Progres pencatatan"
                tone="teal"
              />
              <p className="text-xs text-ink-subtle">
                Termasuk jadwal mendatang. Riwayat dicatat orang tua, bukan verifikasi perlindungan
                medis.
              </p>
            </Card>
          </div>

          {/* Timeline card */}
          <Card className="space-y-6">
            <div className="space-y-1 border-b border-line pb-4">
              <h2 className="text-base font-semibold text-ink">Jadwal imunisasi IDAI (0–18 bulan)</h2>
              <p className="text-xs text-ink-subtle">
                Hepatitis B: dosis lahir (&lt;24 jam). Tanggal merupakan acuan pencatatan, bukan
                rekomendasi imunisasi kejar.
              </p>
            </div>

            {!data.doses.length && (
              <p className="text-sm text-ink-muted">
                Jadwal belum disiapkan. Hubungi pengelola aplikasi.
              </p>
            )}

            <div className="space-y-8">
              {[...new Set(data.doses.map((d) => d.ageMonths))].map((age) => (
                <section key={age} className="space-y-3">
                  <h3 className="inline-flex items-center rounded-full bg-surface-warm px-3 py-1 text-xs font-bold uppercase tracking-wide text-teal-800">
                    {age === 0 ? "Saat lahir" : `${age} bulan`}
                  </h3>
                  <div className="space-y-3 border-l-2 border-line pl-4">
                    {data.doses
                      .filter((d) => d.ageMonths === age)
                      .map((d) => {
                        const isDone = d.status === "completed";
                        return (
                          <article
                            key={d.id}
                            className={`rounded-2xl border p-4 transition-colors ${
                              isDone
                                ? "border-emerald-200/80 bg-emerald-50/30"
                                : d.overdue
                                  ? "border-rose-200 bg-rose-50/40"
                                  : "border-line bg-surface"
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-sm font-bold text-ink">
                                    {d.vaccineName} — dosis {d.doseNumber}
                                  </h4>
                                  <Badge
                                    variant={isDone ? "success" : d.overdue ? "danger" : "neutral"}
                                  >
                                    {isDone ? (
                                      <>
                                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                        Tercatat
                                      </>
                                    ) : d.overdue ? (
                                      <>
                                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                        Lewat jadwal
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                        Belum tercatat
                                      </>
                                    )}
                                  </Badge>
                                </div>
                                {VACCINE_DESCRIPTIONS[d.vaccineName] && (
                                  <p className="text-xs leading-relaxed text-ink-muted">
                                    {VACCINE_DESCRIPTIONS[d.vaccineName]}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-subtle">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                Jadwal: {d.dueDate}
                              </span>
                              {d.administeredDate && (
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 tabular-nums">
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Tercatat: {d.administeredDate}
                                </span>
                              )}
                              {d.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                  {d.location}
                                </span>
                              )}
                            </div>

                            {d.notes && (
                              <p className="mt-2 rounded-lg bg-surface-warm px-3 py-1.5 text-xs italic text-ink-muted">
                                {d.notes}
                              </p>
                            )}

                            {d.aefi && (
                              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                  Reaksi KIPI tercatat
                                </p>
                                <p className="mt-0.5 text-xs text-amber-700">
                                  {d.aefi.symptoms.map((s) => SYMPTOM_LABELS[s] ?? s).join(", ")}
                                  {d.aefi.temperatureCelsius ? ` • ${d.aefi.temperatureCelsius}°C` : ""}
                                  {d.aefi.severity !== "mild"
                                    ? ` • ${d.aefi.severity === "severe" ? "Berat" : "Sedang"}`
                                    : ""}
                                </p>
                              </div>
                            )}

                            <div className="mt-4 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant={d.administeredDate ? "outline" : "primary"}
                                onClick={() => {
                                  mutation.reset();
                                  setEditing(d);
                                }}
                              >
                                {d.administeredDate ? "Koreksi" : "Catat pemberian"}
                              </Button>
                              {d.administeredDate && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => {
                                      aefiMutation.reset();
                                      aefiDeleteMutation.reset();
                                      setAefiTarget(d);
                                    }}
                                  >
                                    {d.aefi ? "Edit Reaksi KIPI" : "Catat Reaksi (KIPI)"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      mutation.reset();
                                      setReset(d);
                                    }}
                                  >
                                    Batalkan pencatatan
                                  </Button>
                                </>
                              )}
                            </div>
                          </article>
                        );
                      })}
                  </div>
                </section>
              ))}
            </div>
          </Card>
        </>
      )}

      {editing && (
        <Modal
          title={`${editing.vaccineName} — dosis ${editing.doseNumber}`}
          description="Lengkapi informasi pemberian imunisasi anak."
          busy={mutation.isPending}
          onClose={() => {
            if (!mutation.isPending) setEditing(null);
          }}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              mutation.mutate({
                id: editing.id,
                input: {
                  administeredDate: String(f.get("date")),
                  location: String(f.get("location")) || null,
                  notes: String(f.get("notes")) || null,
                },
              });
            }}
          >
            <Input
              id="vaccination-date"
              label="Tanggal pemberian"
              name="date"
              type="date"
              required
              min={child.data?.data.dateOfBirth}
              defaultValue={editing.administeredDate ?? ""}
            />
            <Input
              id="vaccination-location"
              label="Tempat (opsional)"
              name="location"
              maxLength={255}
              defaultValue={editing.location ?? ""}
            />
            <Input
              id="vaccination-notes"
              label="Catatan (opsional)"
              name="notes"
              maxLength={1000}
              defaultValue={editing.notes ?? ""}
            />
            {mutation.isError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                Gagal menyimpan. Tanggal harus antara kelahiran dan hari ini.
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              <Button
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => setEditing(null)}
              >
                Tutup
              </Button>
              <Button loading={mutation.isPending} type="submit">
                {mutation.isPending ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {aefiTarget && (
        <AefiModal
          vaccineName={aefiTarget.vaccineName}
          doseNumber={aefiTarget.doseNumber}
          existing={aefiTarget.aefi}
          busy={aefiMutation.isPending || aefiDeleteMutation.isPending}
          onSave={(input) => aefiMutation.mutate({ recordId: aefiTarget.id, input })}
          onDelete={aefiTarget.aefi ? () => aefiDeleteMutation.mutate(aefiTarget.id) : undefined}
          onClose={() => {
            if (!aefiMutation.isPending && !aefiDeleteMutation.isPending) {
              setAefiTarget(null);
            }
          }}
        />
      )}

      <ConfirmationDialog
        open={!!reset}
        title="Batalkan pencatatan?"
        description="Tanggal pemberian akan dikosongkan. Jadwal tetap tersedia."
        confirmLabel="Batalkan pencatatan"
        variant="danger"
        loading={mutation.isPending}
        onCancel={() => {
          if (!mutation.isPending) setReset(null);
        }}
        onConfirm={() => {
          if (reset) mutation.mutate({ id: reset.id, input: { administeredDate: null } });
        }}
      />

      {showPrint && data && child.data && (
        <PrintVaccinationCard
          childName={child.data.data.name}
          dateOfBirth={child.data.data.dateOfBirth}
          doses={data.doses}
          nationalStatus={data.nationalStatus}
          onClose={() => setShowPrint(false)}
        />
      )}
    </div>
  );
}
