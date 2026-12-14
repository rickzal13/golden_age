import type {
  AefiInput,
  VaccinationDose,
  VaccinationInput,
  VaccinationOverview,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AefiModal } from "../../../components/ui/AefiModal";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { PrintVaccinationCard } from "../../../components/ui/PrintVaccinationCard";
import {
  Button,
  Card,
  Input,
  Modal,
  VaccinationProgress,
} from "../../../components/ui/VaccinationPrimitives";
import { VaccinationStatusBadge } from "../../../components/ui/VaccinationStatusBadge";
import { apiClient } from "../../../lib/api-client";

/** Deskripsi lengkap vaksin berdasarkan nama kode (vaccineName dari DB) */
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
  const navigate = useNavigate();
  const client = useQueryClient();
  const [editing, setEditing] = useState<VaccinationDose | null>(null);
  const [reset, setReset] = useState<VaccinationDose | null>(null);
  const [aefiTarget, setAefiTarget] = useState<VaccinationDose | null>(null);
  const [showPrint, setShowPrint] = useState(false);
  const [message, setMessage] = useState("");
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
      setMessage("Catatan imunisasi berhasil disimpan.");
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
      setMessage("Catatan KIPI berhasil disimpan.");
    },
  });
  const aefiDeleteMutation = useMutation({
    mutationFn: (recordId: string) =>
      apiClient.delete(`api/v1/children/${childId}/vaccinations/${recordId}/aefi`).json(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      setAefiTarget(null);
      setMessage("Catatan KIPI berhasil dihapus.");
    },
  });
  const data = query.data?.data;
  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4">
      <ChildSelector onChange={(id) => navigate(`/children/${id}/vaccinations`)} />
      <header>
        <Link to={`/children/${childId}`}>Kembali ke profil anak</Link>
        <h1 className="text-2xl font-semibold">
          Imunisasi — {child.data?.data.name ?? "Memuat anak…"}
        </h1>
      </header>
      <output>{message}</output>
      {(query.isPending || child.isPending) && <output>Memuat jadwal…</output>}
      {(query.isError || child.isError) && (
        <Card>
          <p role="alert">Data gagal dimuat.</p>
          <Button
            onClick={() => {
              void query.refetch();
              void child.refetch();
            }}
          >
            Coba lagi
          </Button>
        </Card>
      )}
      {data && !data.available && <Card>Jadwal untuk negara anak belum tersedia.</Card>}
      {data?.available && (
        <>
          {/* National Status Card */}
          <Card>
            <h2 className="font-semibold">Status Imunisasi (IDAI)</h2>
            <VaccinationStatusBadge status={data.nationalStatus} />
          </Card>

          <Card>
            <h2 className="font-semibold">Progres pencatatan</h2>
            <p>
              {data.summary.completed} dari {data.summary.total} dosis (
              {data.summary.progressPercent}%)
            </p>
            <VaccinationProgress value={data.summary.progressPercent} />
            <p>
              Termasuk jadwal mendatang. Riwayat dicatat orang tua, bukan verifikasi perlindungan
              medis.
            </p>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-semibold">Jadwal imunisasi IDAI (0–18 bulan)</h2>
              <Button variant="secondary" onClick={() => setShowPrint(true)}>
                🖨️ Cetak Kartu Imunisasi
              </Button>
            </div>
            <p>
              Hepatitis B: dosis lahir (&lt;24 jam). Tanggal merupakan acuan pencatatan, bukan
              rekomendasi imunisasi kejar.
            </p>
            {!data.doses.length && <p>Jadwal belum disiapkan. Hubungi pengelola aplikasi.</p>}
            {[...new Set(data.doses.map((d) => d.ageMonths))].map((age) => (
              <section key={age} className="space-y-4">
                <h3 className="font-semibold">{age === 0 ? "Saat lahir" : `${age} bulan`}</h3>
                {data.doses
                  .filter((d) => d.ageMonths === age)
                  .map((d) => (
                    <article key={d.id} className="space-y-2 border-b border-gray-100 pb-4">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {d.vaccineName} — dosis {d.doseNumber}
                        </h4>
                        {VACCINE_DESCRIPTIONS[d.vaccineName] && (
                          <p className="mt-0.5 text-sm text-gray-500">
                            {VACCINE_DESCRIPTIONS[d.vaccineName]}
                          </p>
                        )}
                      </div>
                      <p>Jadwal: {d.dueDate}</p>
                      <p>
                        {d.status === "completed"
                          ? `Tercatat: ${d.administeredDate}`
                          : d.overdue
                            ? "Belum tercatat — lewat jadwal"
                            : "Belum tercatat"}
                      </p>
                      {d.location && <p>{d.location}</p>}
                      {d.notes && <p>{d.notes}</p>}

                      {/* AEFI indicator */}
                      {d.aefi && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                          <p className="text-xs font-semibold text-amber-800">
                            ⚠ Reaksi KIPI tercatat
                          </p>
                          <p className="text-xs text-amber-700">
                            {d.aefi.symptoms.map((s) => SYMPTOM_LABELS[s] ?? s).join(", ")}
                            {d.aefi.temperatureCelsius ? ` • ${d.aefi.temperatureCelsius}°C` : ""}
                            {d.aefi.severity !== "mild"
                              ? ` • ${d.aefi.severity === "severe" ? "Berat" : "Sedang"}`
                              : ""}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button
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
                              variant="secondary"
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
                  ))}
              </section>
            ))}
          </Card>
        </>
      )}
      {mutation.isError && (
        <p role="alert">Catatan gagal disimpan. Periksa tanggal dan coba lagi.</p>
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
              <p role="alert">Gagal menyimpan. Tanggal harus antara kelahiran dan hari ini.</p>
            )}
            <div className="flex flex-wrap justify-end gap-4 border-t border-gray-100 pt-4">
              <Button disabled={mutation.isPending} type="submit">
                {mutation.isPending ? "Menyimpan…" : "Simpan"}
              </Button>
              <Button type="button" disabled={mutation.isPending} onClick={() => setEditing(null)}>
                Tutup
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
