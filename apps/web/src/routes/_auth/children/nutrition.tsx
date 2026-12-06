import {
  BREAST_SIDE_LABELS,
  type CreateNutritionLogInput,
  FEEDING_TYPE_LABELS,
  FOOD_GROUP_LABELS,
  MEAL_SLOT_LABELS,
  type NutritionLogItem,
  type NutritionOverview,
  PORTION_LABELS,
  TEXTURE_LABELS,
  foodGroups,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { NutritionLogForm } from "../../../components/ui/NutritionLogForm";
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

export default function NutritionPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const client = useQueryClient();

  const today = todayJakarta();
  const [selectedDate, setSelectedDate] = useState(today);
  const [editing, setEditing] = useState<NutritionLogItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NutritionLogItem | null>(null);
  const [activeTab, setActiveTab] = useState<"logs" | "reactions">("logs");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const queryKey = ["nutrition", childId, selectedDate];

  const childQuery = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });

  const nutritionQuery = useQuery({
    queryKey,
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}/nutrition?date=${selectedDate}`)
        .json<{ data: NutritionOverview }>(),
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateNutritionLogInput) =>
      apiClient
        .post(`api/v1/children/${childId}/nutrition`, { json: input })
        .json<{ data: NutritionOverview }>(),
    onSuccess: (res) => {
      setSelectedDate(res.data.selectedDate);
      client.setQueryData(["nutrition", childId, res.data.selectedDate], res);
      setErrorMsg("");
      setFeedback("Catatan nutrisi berhasil disimpan.");
    },
    onError: () => {
      setFeedback("");
      setErrorMsg("Gagal menyimpan catatan nutrisi. Periksa tanggal dan input Anda.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ logId, input }: { logId: string; input: CreateNutritionLogInput }) =>
      apiClient
        .patch(`api/v1/children/${childId}/nutrition/${logId}`, { json: input })
        .json<{ data: NutritionOverview }>(),
    onSuccess: async (res) => {
      await client.invalidateQueries({ queryKey: ["nutrition", childId] });
      client.setQueryData(["nutrition", childId, res.data.selectedDate], res);
      setEditing(null);
      setErrorMsg("");
      setFeedback("Catatan nutrisi berhasil diperbarui.");
    },
    onError: () => {
      setFeedback("");
      setErrorMsg("Gagal memperbarui catatan nutrisi.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (logId: string) =>
      apiClient
        .delete(`api/v1/children/${childId}/nutrition/${logId}`)
        .json<{ data: NutritionOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(["nutrition", childId, res.data.selectedDate], res);
      setDeleteTarget(null);
      setErrorMsg("");
      setFeedback("Catatan nutrisi berhasil dihapus.");
    },
    onError: () => {
      setDeleteTarget(null);
      setErrorMsg("Gagal menghapus catatan nutrisi.");
    },
  });

  const child = childQuery.data?.data;
  const data = nutritionQuery.data?.data;

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4">
      <ChildSelector onChange={(id) => navigate(`/children/${id}/nutrition`)} />

      <header className="space-y-1">
        <Link
          to={`/children/${childId}`}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          &larr; Kembali ke profil anak
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          Nutrisi &amp; MPASI — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-gray-600">
            Usia anak:{" "}
            <span className="font-semibold text-gray-900">{data.childAgeMonths} bulan</span>{" "}
            &middot; Tahap:{" "}
            <span className="font-semibold text-teal-700">{data.guidance.ageLabel}</span>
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

      {(nutritionQuery.isPending || childQuery.isPending) && (
        <p className="text-sm text-gray-500">Memuat catatan nutrisi…</p>
      )}

      {(nutritionQuery.isError || childQuery.isError) && (
        <Card>
          <p role="alert" className="text-sm text-rose-600">
            Data nutrisi gagal dimuat.
          </p>
          <Button
            onClick={() => {
              void nutritionQuery.refetch();
              void childQuery.refetch();
            }}
          >
            Coba lagi
          </Button>
        </Card>
      )}

      {data && (
        <>
          {/* Card 1: Ringkasan Harian & Panduan MPASI Usia */}
          <Card>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900">Ringkasan Harian</h2>
                <input
                  aria-label="Pilih tanggal nutrisi"
                  type="date"
                  min={child?.dateOfBirth}
                  max={today}
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-800 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">MPASI / Makan</p>
                  <p className="text-xl font-bold text-teal-800">
                    {data.dailySummary.solidMealsCount}x
                  </p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">Sesi ASI</p>
                  <p className="text-xl font-bold text-teal-800">
                    {data.dailySummary.breastfeedingSessions}x
                    {data.dailySummary.breastfeedingMinutes > 0 && (
                      <span className="ml-1 text-xs font-normal text-gray-600">
                        ({data.dailySummary.breastfeedingMinutes} mnt)
                      </span>
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">Volume Susu</p>
                  <p className="text-xl font-bold text-teal-800">
                    {data.dailySummary.milkVolumeMl} ml
                  </p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                  <p className="text-xs text-gray-500">Kelompok Gizi</p>
                  <p className="text-xl font-bold text-teal-800">
                    {data.dailySummary.foodGroupsCovered.length}/{foodGroups.length}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 space-y-1 text-xs text-gray-600">
                <p className="font-semibold text-gray-800">
                  Panduan Usia ({data.guidance.ageLabel})
                </p>
                <p>Tekstur: {data.guidance.recommendedTexture}</p>
                <p>
                  Frekuensi: {data.guidance.frequency} &middot; Porsi: {data.guidance.portionGuide}
                </p>
                <p className="text-gray-500">{data.guidance.clinicalNote}</p>
              </div>
            </div>
          </Card>

          {/* Card 2: Catat Asupan Baru */}
          <Card>
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-gray-900">Catat Asupan Baru</h2>
              <NutritionLogForm
                logDate={selectedDate}
                minDate={child?.dateOfBirth}
                maxDate={today}
                busy={createMutation.isPending}
                submitLabel="Simpan Catatan"
                onSubmit={(input) => createMutation.mutate(input)}
              />
            </div>
          </Card>

          {/* Card 3: Daftar Log Harian & Catatan Reaksi Makanan */}
          <Card>
            <div className="space-y-4">
              <div className="flex gap-2 border-b border-gray-100 pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("logs")}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    activeTab === "logs"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  Log Tanggal Ini ({data.logs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("reactions")}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    activeTab === "reactions"
                      ? "bg-amber-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  Reaksi Makanan ({data.recentReactions.length})
                </button>
              </div>

              {activeTab === "logs" ? (
                data.logs.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Belum ada catatan nutrisi pada tanggal {selectedDate}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.logs.map((log) => (
                      <article
                        key={log.id}
                        className="rounded-xl border border-gray-200 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                              {FEEDING_TYPE_LABELS[log.feedingType]}
                            </span>
                            {log.mealSlot && (
                              <span className="text-xs font-medium text-gray-600">
                                {MEAL_SLOT_LABELS[log.mealSlot]}
                              </span>
                            )}
                            <span className="text-xs text-gray-400">&middot; {log.loggedAt}</span>
                          </div>
                          {log.portion && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              {PORTION_LABELS[log.portion]}
                            </span>
                          )}
                        </div>

                        {log.foodName && (
                          <p className="text-sm font-semibold text-gray-900">{log.foodName}</p>
                        )}

                        <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                          {log.texture && <span>Tekstur: {TEXTURE_LABELS[log.texture]}</span>}
                          {log.volumeMl !== null && <span>Volume: {log.volumeMl} ml</span>}
                          {log.durationMinutes !== null && (
                            <span>Durasi: {log.durationMinutes} menit</span>
                          )}
                          {log.breastSide && (
                            <span>Sisi: {BREAST_SIDE_LABELS[log.breastSide]}</span>
                          )}
                        </div>

                        {log.foodGroups.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {log.foodGroups.map((group) => (
                              <span
                                key={group}
                                className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-700"
                              >
                                {FOOD_GROUP_LABELS[group]}
                              </span>
                            ))}
                          </div>
                        )}

                        {log.hasReaction && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            ⚠ Reaksi makanan: {log.reactionNotes || "Tercatat adanya reaksi"}
                          </div>
                        )}

                        {log.notes && (
                          <p className="text-xs italic text-gray-600">&ldquo;{log.notes}&rdquo;</p>
                        )}

                        <div className="flex gap-4 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditing(log)}
                            className="text-xs font-semibold text-teal-700 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(log)}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )
              ) : data.recentReactions.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Belum ada catatan reaksi atau alergi makanan.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recentReactions.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1"
                    >
                      <p className="text-xs font-semibold text-amber-800">
                        {item.logDate} &middot; {FEEDING_TYPE_LABELS[item.feedingType]}
                      </p>
                      {item.foodName && (
                        <p className="text-sm font-semibold text-gray-900">{item.foodName}</p>
                      )}
                      <p className="text-xs text-amber-900">
                        {item.reactionNotes || "Reaksi makanan tercatat"}
                      </p>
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
          title="Edit Catatan Nutrisi"
          busy={updateMutation.isPending}
          onClose={() => {
            if (!updateMutation.isPending) setEditing(null);
          }}
        >
          <NutritionLogForm
            logDate={editing.logDate}
            minDate={child?.dateOfBirth}
            maxDate={today}
            initial={editing}
            busy={updateMutation.isPending}
            submitLabel="Perbarui"
            onCancel={() => setEditing(null)}
            onSubmit={(input) => updateMutation.mutate({ logId: editing.id, input })}
          />
        </Modal>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Hapus catatan nutrisi?"
        description="Catatan asupan yang dipilih akan dihapus permanen."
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
