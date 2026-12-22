import {
  DOMAIN_LABELS,
  type KpspAge,
  type KpspOverview,
  type KpspScreeningRecord,
  type SubmitKpspInput,
  calculateKpspResult,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Input } from "../../../components/ui/Input";
import { KpspStatusBadge } from "../../../components/ui/KpspStatusBadge";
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

export default function KpspPage() {
  const { childId } = useParams<{ childId: string }>();
  const client = useQueryClient();

  const [selectedAge, setSelectedAge] = useState<KpspAge | null>(null);
  const [screeningDate, setScreeningDate] = useState<string>(todayJakarta);
  const [answersByAge, setAnswersByAge] = useState<Record<number, (boolean | null)[]>>({});
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<KpspScreeningRecord | null>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<"history" | "stimulation">("history");

  const queryKey = ["kpsp", childId];

  const childQuery = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });

  const kpspQuery = useQuery({
    queryKey,
    queryFn: () => apiClient.get(`api/v1/children/${childId}/kpsp`).json<{ data: KpspOverview }>(),
    refetchOnMount: "always",
  });

  const submitMutation = useMutation({
    mutationFn: (input: SubmitKpspInput) =>
      apiClient
        .post(`api/v1/children/${childId}/kpsp`, { json: input })
        .json<{ data: KpspOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setNotes("");
      setErrorMsg("");
      setFeedback("Hasil skrining KPSP berhasil disimpan.");
      setAnswersByAge((prev) => {
        const next = { ...prev };
        delete next[activeAge];
        return next;
      });
    },
    onError: () => {
      setFeedback("");
      setErrorMsg("Gagal menyimpan skrining. Pastikan tanggal dan seluruh jawaban valid.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (screeningId: string) =>
      apiClient
        .delete(`api/v1/children/${childId}/kpsp/${screeningId}`)
        .json<{ data: KpspOverview }>(),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setDeleteTarget(null);
      setErrorMsg("");
      setFeedback("Riwayat skrining KPSP berhasil dihapus.");
    },
    onError: () => {
      setDeleteTarget(null);
      setErrorMsg("Gagal menghapus riwayat skrining.");
    },
  });

  const data = kpspQuery.data?.data;
  const child = childQuery.data?.data;
  const activeAge = selectedAge ?? data?.recommendedKpspAge ?? 3;
  const activeGroup =
    data?.questionGroups?.find((g) => g.ageMonths === activeAge) ?? data?.questionGroups?.[0];
  const questions = activeGroup?.questions ?? [];

  const currentAnswers: (boolean | null)[] =
    answersByAge[activeAge] && answersByAge[activeAge].length === questions.length
      ? answersByAge[activeAge]
      : Array(questions.length).fill(null);

  const answeredCount = currentAnswers.filter((a) => a !== null).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const previewResult = allAnswered ? calculateKpspResult(currentAnswers as boolean[]) : null;

  function setAnswer(index: number, value: boolean) {
    setErrorMsg("");
    setFeedback("");
    setAnswersByAge((prev) => {
      const base =
        prev[activeAge] && prev[activeAge].length === questions.length
          ? [...prev[activeAge]]
          : Array(questions.length).fill(null);
      base[index] = value;
      return { ...prev, [activeAge]: base };
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          to={`/children/${childId}`}
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Profil anak
        </Link>
        <Link
          to={`/children/${childId}/milestones`}
          className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:text-teal-800"
        >
          Checklist Milestone
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Skrining SDIDTK
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Skrining KPSP &amp; Red Flags — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-ink-muted">
            Usia anak: <span className="font-semibold text-ink">{data.childAgeMonths} bulan</span>{" "}
            &middot; Jadwal KPSP disarankan:{" "}
            <span className="font-semibold text-teal-700">{data.recommendedKpspAge} bulan</span>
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

      {(kpspQuery.isPending || childQuery.isPending) && (
        <div className="space-y-6">
          <CardSkeleton lines={3} />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      )}

      {(kpspQuery.isError || childQuery.isError) && (
        <EmptyState
          title="Data skrining KPSP gagal dimuat."
          action={
            <Button
              onClick={() => {
                void kpspQuery.refetch();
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
          {/* Card 1: Status Skrining Terakhir & Tanda Bahaya */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">
                Ringkasan Perkembangan &amp; Tanda Bahaya
              </h2>
              {data.latestScreening && (
                <span className="text-xs text-ink-subtle tabular-nums">
                  Terakhir: KPSP {data.latestScreening.ageMonths} bln (
                  {data.latestScreening.screeningDate})
                </span>
              )}
            </div>

            {data.latestScreening ? (
              <KpspStatusBadge
                interpretation={data.latestScreening.interpretation}
                yesCount={data.latestScreening.yesCount}
                totalQuestions={data.latestScreening.totalQuestions}
              />
            ) : (
              <div className="rounded-xl bg-surface-warm p-4 text-sm text-ink-muted">
                Belum ada riwayat skrining KPSP. Lakukan pemeriksaan singkat di bawah sesuai usia
                anak.
              </div>
            )}

            {data.redFlags.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {data.redFlags.length} Tanda Bahaya (Red Flag) Terdeteksi
                  </p>
                  <Link
                    to={`/children/${childId}/milestones`}
                    className="text-xs font-semibold text-rose-700 underline underline-offset-2"
                  >
                    Periksa Milestone
                  </Link>
                </div>
                <ul className="space-y-1.5 text-xs text-rose-700">
                  {data.redFlags.slice(0, 4).map((flag) => (
                    <li key={flag.milestoneId} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          flag.severity === "high" ? "bg-rose-600" : "bg-amber-500"
                        }`}
                      />
                      <span>{flag.message}</span>
                    </li>
                  ))}
                </ul>
                {data.redFlags.length > 4 && (
                  <p className="text-xs font-medium text-rose-700">
                    +{data.redFlags.length - 4} milestone usia sebelumnya belum tercatat.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Tidak ada tanda bahaya keterlambatan dari catatan milestone usia sebelumnya.
              </div>
            )}
          </Card>

          {/* Card 2: Formulir KPSP Interaktif */}
          <Card>
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!allAnswered || !activeGroup) {
                  setErrorMsg("Mohon jawab seluruh pertanyaan KPSP (Ya/Tidak) terlebih dahulu.");
                  return;
                }
                submitMutation.mutate({
                  ageMonths: activeGroup.ageMonths,
                  screeningDate,
                  answers: currentAnswers as boolean[],
                  notes: notes.trim() || null,
                });
              }}
            >
              <div className="space-y-3 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-ink">
                    Formulir KPSP (Kemenkes SDIDTK)
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.questionGroups.map((group) => {
                    const isSelected = group.ageMonths === activeGroup?.ageMonths;
                    const isRecommended = group.ageMonths === data.recommendedKpspAge;
                    return (
                      <button
                        key={group.ageMonths}
                        type="button"
                        onClick={() => {
                          setSelectedAge(group.ageMonths);
                          setErrorMsg("");
                          setFeedback("");
                        }}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                            : isRecommended
                              ? "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                              : "border-line bg-surface-warm text-ink-muted hover:text-ink"
                        }`}
                      >
                        <span>{group.ageMonths} bln</span>
                        {isRecommended && (
                          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Input
                id="kpsp-screening-date"
                label="Tanggal pemeriksaan"
                type="date"
                required
                min={child?.dateOfBirth}
                max={todayJakarta()}
                value={screeningDate}
                onChange={(e) => setScreeningDate(e.target.value)}
              />

              <div className="space-y-3">
                {questions.map((question, idx) => {
                  const ans = currentAnswers[idx];
                  return (
                    <div
                      key={question.id}
                      className="space-y-3 rounded-2xl border border-line bg-surface-warm/50 p-4"
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-teal-700">
                          Pertanyaan {question.questionNumber} &middot;{" "}
                          {DOMAIN_LABELS[question.domain]}
                        </span>
                        <p className="text-sm font-semibold text-ink">{question.questionText}</p>
                        {question.instructionText && (
                          <p className="text-xs text-ink-muted">
                            Petunjuk: {question.instructionText}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setAnswer(idx, true)}
                          className={`flex-1 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            ans === true
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-line bg-surface text-ink-muted hover:border-emerald-300 hover:text-ink"
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnswer(idx, false)}
                          className={`flex-1 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            ans === false
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-line bg-surface text-ink-muted hover:border-rose-300 hover:text-ink"
                          }`}
                        >
                          Tidak
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {previewResult && (
                <KpspStatusBadge
                  interpretation={previewResult.interpretation}
                  yesCount={previewResult.yesCount}
                  totalQuestions={previewResult.totalQuestions}
                />
              )}

              <Input
                id="kpsp-notes"
                label="Catatan tambahan (opsional)"
                maxLength={1000}
                placeholder="Misalnya kondisi anak saat diperiksa atau tindak lanjut"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="text-xs font-medium text-ink-subtle tabular-nums">
                  Terjawab {answeredCount} dari {questions.length} pertanyaan
                </span>
                <Button
                  type="submit"
                  loading={submitMutation.isPending}
                  disabled={!allAnswered}
                >
                  {submitMutation.isPending ? "Menyimpan…" : "Simpan Hasil KPSP"}
                </Button>
              </div>
            </form>
          </Card>

          {/* Card 3: Riwayat Skrining & Panduan Stimulasi */}
          <Card className="space-y-4">
            <div className="flex gap-1 rounded-xl border border-line bg-surface-warm p-1">
              <button
                type="button"
                onClick={() => setActiveBottomTab("history")}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeBottomTab === "history"
                    ? "bg-surface text-teal-800 shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Riwayat Skrining ({data.screenings.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveBottomTab("stimulation")}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeBottomTab === "stimulation"
                    ? "bg-surface text-teal-800 shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                Panduan Stimulasi ({data.stimulationTips.length})
              </button>
            </div>

            {activeBottomTab === "history" ? (
              data.screenings.length === 0 ? (
                <EmptyState
                  icon={<ClipboardCheck className="h-5 w-5" />}
                  title="Belum ada riwayat pemeriksaan KPSP."
                />
              ) : (
                <div className="space-y-3">
                  {data.screenings.map((item) => (
                    <article
                      key={item.id}
                      className="space-y-2 rounded-2xl border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            KPSP Usia {item.ageMonths} Bulan
                          </p>
                          <p className="text-xs text-ink-subtle tabular-nums">
                            Tanggal: {item.screeningDate}
                          </p>
                        </div>
                        <KpspStatusBadge
                          interpretation={item.interpretation}
                          yesCount={item.yesCount}
                          totalQuestions={item.totalQuestions}
                          compact
                        />
                      </div>
                      {item.notes && (
                        <p className="text-xs italic text-ink-muted">&ldquo;{item.notes}&rdquo;</p>
                      )}
                      <div>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus riwayat
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-3">
                {data.stimulationTips.map((tip) => (
                  <article
                    key={tip.id}
                    className="space-y-1 rounded-2xl border border-teal-200/60 bg-teal-50/40 p-4"
                  >
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {tip.domainLabel}
                    </p>
                    <h3 className="text-sm font-semibold text-ink">{tip.title}</h3>
                    <p className="text-xs leading-relaxed text-ink-muted">{tip.activity}</p>
                  </article>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Hapus riwayat skrining KPSP?"
        description="Data hasil skrining yang dipilih akan dihapus permanen."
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
