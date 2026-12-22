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
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Pencil,
  Trash2,
  Utensils,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Modal } from "../../../components/ui/Modal";
import { NutritionLogForm } from "../../../components/ui/NutritionLogForm";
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

export default function NutritionPage() {
  const { childId } = useParams<{ childId: string }>();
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
          Pemantauan Gizi
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Nutrisi &amp; MPASI — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-ink-muted">
            Usia anak: <span className="font-semibold text-ink">{data.childAgeMonths} bulan</span>{" "}
            &middot; Tahap:{" "}
            <span className="font-semibold text-teal-700">{data.guidance.ageLabel}</span>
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

      {(nutritionQuery.isPending || childQuery.isPending) && (
        <div className="space-y-6">
          <CardSkeleton lines={3} />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      )}

      {(nutritionQuery.isError || childQuery.isError) && (
        <EmptyState
          title="Data nutrisi gagal dimuat."
          action={
            <Button
              onClick={() => {
                void nutritionQuery.refetch();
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
          {/* Card 1: Ringkasan Harian & Panduan MPASI Usia */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Ringkasan Harian</h2>
              <input
                aria-label="Pilih tanggal nutrisi"
                type="date"
                min={child?.dateOfBirth}
                max={today}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="rounded-xl border border-line bg-surface-warm px-3 py-2 text-xs font-semibold text-ink focus:border-teal-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">MPASI / Makan</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {data.dailySummary.solidMealsCount}x
                </p>
              </div>
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Sesi ASI</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {data.dailySummary.breastfeedingSessions}x
                  {data.dailySummary.breastfeedingMinutes > 0 && (
                    <span className="ml-1 text-xs font-normal text-ink-muted">
                      ({data.dailySummary.breastfeedingMinutes} mnt)
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Volume Susu</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                  {data.dailySummary.milkVolumeMl} ml
                </p>
              </div>
              <div className="rounded-xl bg-surface-warm p-3">
                <p className="text-xs font-medium text-ink-subtle">Kelompok Gizi</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-teal-800">
                  {data.dailySummary.foodGroupsCovered.length}/{foodGroups.length}
                </p>
              </div>
            </div>

            <div className="space-y-1 rounded-xl border border-teal-200/60 bg-teal-50/40 p-3.5 text-xs text-ink-muted">
              <p className="font-semibold text-teal-800">
                Panduan Usia ({data.guidance.ageLabel})
              </p>
              <p>Tekstur: {data.guidance.recommendedTexture}</p>
              <p>
                Frekuensi: {data.guidance.frequency} &middot; Porsi: {data.guidance.portionGuide}
              </p>
              <p className="text-ink-subtle">{data.guidance.clinicalNote}</p>
            </div>
          </Card>

          {/* Card 2: Catat Asupan Baru */}
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-ink">Catat Asupan Baru</h2>
            <NutritionLogForm
              logDate={selectedDate}
              minDate={child?.dateOfBirth}
              maxDate={today}
              busy={createMutation.isPending}
              submitLabel="Simpan Catatan"
              onSubmit={(input) => createMutation.mutate(input)}
            />
          </Card>

          {/* Card 3: Daftar Log Harian & Reaksi Makanan */}
          <Card className="space-y-4">
            <div className="flex gap-1 rounded-xl border border-line bg-surface-warm p-1">
              <button
                type="button"
                onClick={() => setActiveTab("logs")}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "logs"
                    ? "bg-surface text-teal-800 shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Log Tanggal Ini ({data.logs.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("reactions")}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "reactions"
                    ? "bg-surface text-amber-700 shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Reaksi Makanan ({data.recentReactions.length})
              </button>
            </div>

            {activeTab === "logs" ? (
              data.logs.length === 0 ? (
                <EmptyState
                  icon={<Utensils className="h-5 w-5" />}
                  title={`Belum ada catatan nutrisi pada tanggal ${selectedDate}.`}
                />
              ) : (
                <div className="space-y-3">
                  {data.logs.map((log) => (
                    <article
                      key={log.id}
                      className="space-y-2 rounded-2xl border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="teal">{FEEDING_TYPE_LABELS[log.feedingType]}</Badge>
                          {log.mealSlot && (
                            <span className="text-xs font-medium text-ink-muted">
                              {MEAL_SLOT_LABELS[log.mealSlot]}
                            </span>
                          )}
                          <span className="text-xs text-ink-subtle tabular-nums">
                            &middot; {log.loggedAt}
                          </span>
                        </div>
                        {log.portion && (
                          <Badge variant="success">{PORTION_LABELS[log.portion]}</Badge>
                        )}
                      </div>

                      {log.foodName && (
                        <p className="text-sm font-semibold text-ink">{log.foodName}</p>
                      )}

                      <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
                        {log.texture && <span>Tekstur: {TEXTURE_LABELS[log.texture]}</span>}
                        {log.volumeMl !== null && (
                          <span className="tabular-nums">Volume: {log.volumeMl} ml</span>
                        )}
                        {log.durationMinutes !== null && (
                          <span className="tabular-nums">Durasi: {log.durationMinutes} menit</span>
                        )}
                        {log.breastSide && <span>Sisi: {BREAST_SIDE_LABELS[log.breastSide]}</span>}
                      </div>

                      {log.foodGroups.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {log.foodGroups.map((group) => (
                            <Badge key={group} variant="neutral">
                              {FOOD_GROUP_LABELS[group]}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {log.hasReaction && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Reaksi makanan: {log.reactionNotes || "Tercatat adanya reaksi"}
                          </span>
                        </div>
                      )}

                      {log.notes && (
                        <p className="text-xs italic text-ink-muted">&ldquo;{log.notes}&rdquo;</p>
                      )}

                      <div className="flex gap-4 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditing(log)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(log)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : data.recentReactions.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="Belum ada catatan reaksi atau alergi makanan."
              />
            ) : (
              <div className="space-y-3">
                {data.recentReactions.map((item) => (
                  <article
                    key={item.id}
                    className="space-y-1 rounded-2xl border border-amber-200 bg-amber-50/60 p-4"
                  >
                    <p className="text-xs font-semibold text-amber-700 tabular-nums">
                      {item.logDate} &middot; {FEEDING_TYPE_LABELS[item.feedingType]}
                    </p>
                    {item.foodName && (
                      <p className="text-sm font-semibold text-ink">{item.foodName}</p>
                    )}
                    <p className="text-xs text-amber-700">
                      {item.reactionNotes || "Reaksi makanan tercatat"}
                    </p>
                  </article>
                ))}
              </div>
            )}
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
