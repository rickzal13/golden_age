import {
  DOMAIN_LABELS,
  type KpspAge,
  type KpspOverview,
  type KpspScreeningRecord,
  type SubmitKpspInput,
  calculateKpspResult,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { KpspStatusBadge } from "../../../components/ui/KpspStatusBadge";
import { Button, Card, Input } from "../../../components/ui/VaccinationPrimitives";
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
  const navigate = useNavigate();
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
    <div className="mx-auto max-w-2xl space-y-6 p-4">
      <ChildSelector onChange={(id) => navigate(`/children/${id}/kpsp`)} />

      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-teal-700">
          <Link to={`/children/${childId}`} className="hover:underline">
            &larr; Profil anak
          </Link>
          <span className="text-gray-300">|</span>
          <Link to={`/children/${childId}/milestones`} className="hover:underline">
            Checklist Milestone
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">
          Skrining KPSP &amp; Red Flags — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-gray-600">
            Usia anak:{" "}
            <span className="font-semibold text-gray-900">{data.childAgeMonths} bulan</span>{" "}
            &middot; Jadwal KPSP disarankan:{" "}
            <span className="font-semibold text-teal-700">{data.recommendedKpspAge} bulan</span>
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

      {(kpspQuery.isPending || childQuery.isPending) && (
        <p className="text-sm text-gray-500">Memuat kuesioner skrining KPSP…</p>
      )}

      {(kpspQuery.isError || childQuery.isError) && (
        <Card>
          <p role="alert" className="text-sm text-rose-600">
            Data skrining KPSP gagal dimuat.
          </p>
          <Button
            onClick={() => {
              void kpspQuery.refetch();
              void childQuery.refetch();
            }}
          >
            Coba lagi
          </Button>
        </Card>
      )}

      {data && (
        <>
          {/* Card 1: Status Skrining Terakhir & Tanda Bahaya (Red Flags) */}
          <Card>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900">
                  Ringkasan Perkembangan &amp; Tanda Bahaya
                </h2>
                {data.latestScreening && (
                  <span className="text-xs text-gray-500">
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
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
                  Belum ada riwayat skrining KPSP. Lakukan pemeriksaan singkat di bawah sesuai usia
                  anak.
                </div>
              )}

              {data.redFlags.length > 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-rose-800">
                      ⚠ {data.redFlags.length} Tanda Bahaya (Red Flag) Terdeteksi
                    </p>
                    <Link
                      to={`/children/${childId}/milestones`}
                      className="text-xs font-semibold text-rose-700 underline"
                    >
                      Periksa Milestone
                    </Link>
                  </div>
                  <ul className="space-y-1.5 text-xs text-rose-700">
                    {data.redFlags.slice(0, 4).map((flag) => (
                      <li key={flag.milestoneId} className="flex items-start gap-2">
                        <span className="font-bold">{flag.severity === "high" ? "🔴" : "🟠"}</span>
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
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-800">
                  ✓ Tidak ada tanda bahaya keterlambatan dari catatan milestone usia sebelumnya.
                </div>
              )}
            </div>
          </Card>

          {/* Card 2: Kuesioner Skrining KPSP Interaktif */}
          <Card>
            <form
              className="space-y-4"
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
              <div className="space-y-2 border-b border-gray-100 pb-4">
                <h2 className="text-base font-semibold text-gray-900">
                  Formulir KPSP (Kemenkes SDIDTK)
                </h2>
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
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "border-teal-600 bg-teal-600 text-white"
                            : isRecommended
                              ? "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
                              : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {group.ageMonths} bln{isRecommended ? " ★" : ""}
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
                      className="rounded-xl border border-gray-200 bg-white p-4 space-y-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-teal-700">
                            Pertanyaan {question.questionNumber} &middot;{" "}
                            {DOMAIN_LABELS[question.domain]}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-gray-900">{question.questionText}</p>
                        {question.instructionText && (
                          <p className="text-xs text-gray-500">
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
                              : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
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
                              : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <span className="text-xs text-gray-500">
                  Terjawab {answeredCount} dari {questions.length} pertanyaan
                </span>
                <Button type="submit" disabled={submitMutation.isPending || !allAnswered}>
                  {submitMutation.isPending ? "Menyimpan…" : "Simpan Hasil KPSP"}
                </Button>
              </div>
            </form>
          </Card>

          {/* Card 3: Riwayat Skrining & Panduan Stimulasi Harian */}
          <Card>
            <div className="space-y-4">
              <div className="flex gap-2 border-b border-gray-100 pb-3">
                <button
                  type="button"
                  onClick={() => setActiveBottomTab("history")}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    activeBottomTab === "history"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  Riwayat Skrining ({data.screenings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBottomTab("stimulation")}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    activeBottomTab === "stimulation"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  Panduan Stimulasi ({data.stimulationTips.length})
                </button>
              </div>

              {activeBottomTab === "history" ? (
                data.screenings.length === 0 ? (
                  <p className="text-sm text-gray-500">Belum ada riwayat pemeriksaan KPSP.</p>
                ) : (
                  <div className="space-y-3">
                    {data.screenings.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-xl border border-gray-200 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              KPSP Usia {item.ageMonths} Bulan
                            </p>
                            <p className="text-xs text-gray-500">Tanggal: {item.screeningDate}</p>
                          </div>
                          <KpspStatusBadge
                            interpretation={item.interpretation}
                            yesCount={item.yesCount}
                            totalQuestions={item.totalQuestions}
                            compact
                          />
                        </div>
                        {item.notes && (
                          <p className="text-xs italic text-gray-600">&ldquo;{item.notes}&rdquo;</p>
                        )}
                        <div>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="text-xs font-medium text-rose-600 hover:underline"
                          >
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
                      className="rounded-xl border border-teal-100 bg-teal-50/40 p-4 space-y-1"
                    >
                      <p className="text-xs font-semibold text-teal-700">{tip.domainLabel}</p>
                      <h3 className="text-sm font-semibold text-gray-900">{tip.title}</h3>
                      <p className="text-xs text-gray-600 leading-relaxed">{tip.activity}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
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
