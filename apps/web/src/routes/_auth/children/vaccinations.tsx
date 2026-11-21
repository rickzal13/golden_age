import type { VaccinationDose, VaccinationInput, VaccinationOverview } from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import {
  Button,
  Card,
  Input,
  Modal,
  VaccinationProgress,
} from "../../../components/ui/VaccinationPrimitives";
import { apiClient } from "../../../lib/api-client";
export default function VaccinationsPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [editing, setEditing] = useState<VaccinationDose | null>(null);
  const [reset, setReset] = useState<VaccinationDose | null>(null);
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
            <h2 className="font-semibold">Jadwal rutin bayi–baduta Indonesia</h2>
            <p>
              Hepatitis B-0: jadwal lahir (&lt;24 jam). b-OPV pertama: usia 0–1 bulan. Tanggal
              merupakan acuan pencatatan, bukan rekomendasi imunisasi kejar.
            </p>
            {!data.doses.length && <p>Jadwal belum disiapkan. Hubungi pengelola aplikasi.</p>}
            {[...new Set(data.doses.map((d) => d.ageMonths))].map((age) => (
              <section key={age} className="space-y-4">
                <h3 className="font-semibold">{age === 0 ? "Saat lahir" : `${age} bulan`}</h3>
                {data.doses
                  .filter((d) => d.ageMonths === age)
                  .map((d) => (
                    <article key={d.id} className="space-y-2 border-b border-gray-100 pb-4">
                      <h4>
                        {d.vaccineName} — dosis {d.doseNumber}
                      </h4>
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
                      <Button
                        onClick={() => {
                          mutation.reset();
                          setEditing(d);
                        }}
                      >
                        {d.administeredDate ? "Koreksi" : "Catat pemberian"}
                      </Button>
                      {d.administeredDate && (
                        <Button
                          onClick={() => {
                            mutation.reset();
                            setReset(d);
                          }}
                        >
                          Batalkan pencatatan
                        </Button>
                      )}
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
    </div>
  );
}
