import {
  PATIENCE_RATING_LABELS,
  type PatienceRating,
  STIMULATION_SKILL_META,
  type StimulationMission,
  type StimulationOverview,
  type StimulationSkill,
  patienceRatingValues,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  HeartHandshake,
  MessageCircleHeart,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Modal } from "../../../components/ui/Modal";
import { ProgressBar } from "../../../components/ui/ProgressBar";
import { CardSkeleton } from "../../../components/ui/Skeleton";
import { useToast } from "../../../components/ui/Toast";
import {
  completeStimulationSessionApi,
  getStimulationOverviewApi,
  submitStimulationCheckinApi,
} from "../../../features/stimulation/api";

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function MissionItem({
  mission,
  isId,
  completed,
  busy,
  onComplete,
}: {
  mission: StimulationMission;
  isId: boolean;
  completed: boolean;
  busy: boolean;
  onComplete: (mission: StimulationMission) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const totalSeconds = mission.durationMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, remaining]);

  const skillMeta = STIMULATION_SKILL_META[mission.primarySkill];
  const title = isId ? mission.titleId : mission.titleEn;
  const summary = isId ? mission.summaryId : mission.summaryEn;
  const steps = isId ? mission.stepsId : mission.stepsEn;
  const materials = isId ? mission.materialsId : mission.materialsEn;
  const script = isId ? mission.coRegulationScriptId : mission.coRegulationScriptEn;
  const transitionTip = isId ? mission.transitionTipId : mission.transitionTipEn;

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        completed ? "border-emerald-200 bg-emerald-50/50" : "border-line bg-surface-warm/60"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={completed ? "success" : "teal"}>
            {isId ? skillMeta.labelId : skillMeta.labelEn}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-subtle tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {mission.durationMinutes} {isId ? "mnt" : "min"}
          </span>
        </div>
        {completed && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {isId ? "Selesai hari ini" : "Done today"}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-ink-muted">{summary}</p>

      {/* Co-regulation parent script */}
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-teal-200/70 bg-teal-50/70 px-3 py-2.5 text-xs text-teal-900">
        <MessageCircleHeart className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <span className="font-semibold">
            {isId ? "Skrip Tenang Bersama: " : "Co-Regulation Script: "}
          </span>
          <span>{script}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
      >
        {expanded ? (
          <>
            {isId ? "Tutup langkah" : "Hide steps"}
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          </>
        ) : (
          <>
            {isId ? "Lihat langkah & alat" : "View steps & items"}
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </>
        )}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-line pt-3 text-xs text-ink-muted">
          <p>
            <span className="font-semibold text-ink">{isId ? "Alat: " : "Items: "}</span>
            {materials}
          </p>
          <ol className="list-decimal space-y-1 pl-4">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-800">
            <span className="font-semibold">
              {isId ? "Aba-aba transisi: " : "Transition cue: "}
            </span>
            {transitionTip}
          </p>
        </div>
      )}

      {/* Timer + Complete actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="inline-flex items-center gap-1.5">
          <span
            aria-label={isId ? "Timer stimulasi" : "Stimulation timer"}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
              remaining === 0
                ? "bg-emerald-100 text-emerald-800"
                : running
                  ? "bg-teal-100 text-teal-900"
                  : "bg-surface text-ink"
            }`}
          >
            {formatTimer(remaining)}
          </span>
          <button
            type="button"
            onClick={() => setRunning((prev) => !prev)}
            aria-label={running ? (isId ? "Jeda timer" : "Pause timer") : isId ? "Mulai timer" : "Start timer"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-teal-700 hover:bg-teal-50"
          >
            {running ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setRemaining(totalSeconds);
            }}
            aria-label={isId ? "Ulang timer" : "Reset timer"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <Button
          size="sm"
          variant={completed ? "secondary" : "primary"}
          disabled={busy}
          onClick={() => onComplete(mission)}
        >
          {completed
            ? isId
              ? "Catat Lagi"
              : "Log Again"
            : isId
              ? "Tandai Selesai"
              : "Mark Done"}
        </Button>
      </div>
    </div>
  );
}

export default function StimulationPage() {
  const { childId } = useParams<{ childId: string }>();
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();
  const { showToast } = useToast();

  const [checkinOpen, setCheckinOpen] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [checkinNotes, setCheckinNotes] = useState("");

  const [completeTarget, setCompleteTarget] = useState<StimulationMission | null>(null);
  const [rating, setRating] = useState<PatienceRating>(2);
  const [sessionNotes, setSessionNotes] = useState("");

  const queryKey = ["stimulation", childId];

  const query = useQuery({
    queryKey,
    enabled: Boolean(childId),
    queryFn: () => getStimulationOverviewApi(childId ?? ""),
  });

  const checkinMutation = useMutation({
    mutationFn: (payload: {
      responses: Array<{ questionCode: string; score: number }>;
      notes?: string | null;
    }) => submitStimulationCheckinApi(childId ?? "", payload),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setCheckinOpen(false);
      setCheckinNotes("");
      showToast(
        isId ? "Cek cepat disimpan. Misi hari ini diperbarui." : "Check-in saved. Daily missions updated.",
        "success",
      );
    },
    onError: () => {
      showToast(
        isId ? "Gagal menyimpan cek cepat. Coba lagi." : "Failed to save check-in. Please retry.",
        "error",
      );
    },
  });

  const completeMutation = useMutation({
    mutationFn: (mission: StimulationMission) =>
      completeStimulationSessionApi(childId ?? "", {
        missionCode: mission.code,
        title: isId ? mission.titleId : mission.titleEn,
        domain: mission.domain,
        skillTag: mission.primarySkill,
        durationMinutes: mission.durationMinutes,
        patienceRating: rating,
        notes: sessionNotes.trim() || null,
      }),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setCompleteTarget(null);
      setSessionNotes("");
      setRating(2);
      showToast(
        isId ? "Hebat! Sesi stimulasi tercatat." : "Great job! Stimulation session logged.",
        "success",
      );
    },
    onError: () => {
      showToast(
        isId ? "Gagal mencatat sesi. Coba lagi." : "Failed to log session. Please retry.",
        "error",
      );
    },
  });

  const data: StimulationOverview | undefined = query.data?.data;

  const openCheckin = () => {
    if (!data) return;
    const initial: Record<string, number> = {};
    for (const q of data.availableQuestions) {
      const existing = data.latestCheckin?.responses.find((r) => r.questionCode === q.code);
      initial[q.code] = existing ? existing.score : 0;
    }
    setScores(initial);
    setCheckinNotes(data.latestCheckin?.notes ?? "");
    setCheckinOpen(true);
  };

  if (query.isPending) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8">
        <CardSkeleton lines={3} />
        <CardSkeleton lines={4} />
        <CardSkeleton lines={3} />
      </div>
    );
  }

  if (query.isError || !data) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
        <EmptyState
          title={isId ? "Gagal memuat stimulasi harian" : "Unable to load daily stimulation"}
          action={
            <Button onClick={() => void query.refetch()}>
              {isId ? "Coba lagi" : "Retry"}
            </Button>
          }
        />
      </div>
    );
  }

  const progressPct = Math.min(
    100,
    Math.round((data.summary.todayCompletedCount / Math.max(1, data.summary.dailyTargetCount)) * 100),
  );

  const rankedSkills = (Object.entries(data.summary.skillCountsLast7Days) as Array<
    [StimulationSkill, number]
  >)
    .filter(([skill, count]) => count > 0 || data.prioritySkills.includes(skill))
    .sort((a, b) => b[1] - a[1]);

  const maxSkillCount = Math.max(1, ...rankedSkills.map(([, c]) => c));

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4 sm:space-y-6 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 sm:text-xs">
            {isId ? "Rutinitas 10–15 Menit Tanpa Layar" : "10–15 Min Screen-Free Routine"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isId ? "Stimulasi Harian" : "Daily Stimulation"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isId
              ? `Pendampingan sabar, fokus & emosi usia ${data.childAgeMonths} bulan.`
              : `Gentle patience, focus & emotion guidance for ${data.childAgeMonths} months.`}
          </p>
        </div>
        <Button variant="secondary" onClick={openCheckin}>
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          {isId ? "Cek Cepat Area" : "Quick Check-In"}
        </Button>
      </header>

      {/* Primary Card 1: Daily Overview & Priorities */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                {isId ? "Prioritas Hari Ini" : "Today's Focus"}
              </h2>
              <p className="text-xs text-ink-muted tabular-nums">
                {data.summary.todayCompletedCount}/{data.summary.dailyTargetCount}{" "}
                {isId ? "misi selesai" : "missions completed"}
              </p>
            </div>
          </div>
          <Badge variant="teal">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {data.summary.streakDays} {isId ? "hari berturut" : "day streak"}
          </Badge>
        </div>

        <ProgressBar
          value={progressPct}
          label={isId ? "Progres misi hari ini" : "Today's mission progress"}
          tone="teal"
        />

        <div className="flex flex-wrap gap-2">
          {data.prioritySkills.map((skill) => (
            <Badge key={skill} variant="neutral">
              {isId ? STIMULATION_SKILL_META[skill].labelId : STIMULATION_SKILL_META[skill].labelEn}
            </Badge>
          ))}
        </div>

        {(data.hasBiologicalFlag || data.hasOverstimulationFlag) && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              {data.hasBiologicalFlag && (
                <p>
                  {isId
                    ? "Cek kebutuhan dasar dulu (tidur cukup, kenyang, dan gerak fisik) — ini sering menjadi pemicu utama anak mudah tidak sabar."
                    : "Check basic needs first (sleep, hunger, active play)—these often trigger impatience."}
                </p>
              )}
              {data.hasOverstimulationFlag && (
                <p>
                  {isId
                    ? "Tandai risiko overstimulasi layar: coba kurangi video cepat hari ini dan pilih 1–3 mainan tenang sekaligus."
                    : "Overstimulation noted: reduce fast-paced screens today and keep only 1–3 calm toys out."}
                </p>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-ink-subtle">
          {isId
            ? "Catatan: fitur ini panduan pengasuhan & bukan diagnosis medis. Jika keluhan menetap, lanjutkan "
            : "Note: this guide is for everyday parenting support, not a medical diagnosis. If concerns persist, check "}
          <Link to={`/children/${childId}/kpsp`} className="font-semibold text-teal-700 hover:underline">
            {isId ? "Skrining KPSP" : "KPSP Screening"}
          </Link>
          {isId ? " atau konsultasikan ke dokter anak." : " or consult a pediatrician."}
        </p>
      </Card>

      {/* Primary Card 2: Today's Guided Missions */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            {isId ? "3 Misi Stimulasi Hari Ini" : "3 Daily Stimulation Missions"}
          </h2>
          <Link
            to={`/children/${childId}/play`}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            {isId ? "Play & Learn →" : "Play & Learn →"}
          </Link>
        </div>

        <div className="space-y-3">
          {data.dailyMissions.map((mission) => (
            <MissionItem
              key={mission.code}
              mission={mission}
              isId={isId}
              completed={data.summary.todayCompletedCodes.includes(mission.code)}
              busy={completeMutation.isPending}
              onComplete={(m) => {
                setRating(2);
                setSessionNotes("");
                setCompleteTarget(m);
              }}
            />
          ))}
        </div>
      </Card>

      {/* Primary Card 3: 7-Day Balance & Telegram Reminder */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">
              {isId ? "Keseimbangan 7 Hari" : "7-Day Balance"}
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              {data.summary.sessionsLast7Days} {isId ? "sesi" : "sessions"} ·{" "}
              {data.summary.totalMinutesLast7Days} {isId ? "mnt" : "min"}
              {data.summary.averagePatienceRating !== null
                ? ` · ${isId ? "Skor sabar rata-rata" : "Avg calmness"} ${data.summary.averagePatienceRating}/3`
                : ""}
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-warm px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? "Pengingat Telegram" : "Telegram Reminder"}
          </Link>
        </div>

        <div className="space-y-3">
          {rankedSkills.map(([skill, count]) => (
            <div key={skill} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">
                  {isId ? STIMULATION_SKILL_META[skill].labelId : STIMULATION_SKILL_META[skill].labelEn}
                </span>
                <span className="tabular-nums text-ink-muted">
                  {count} {isId ? "sesi" : "sessions"}
                </span>
              </div>
              <ProgressBar
                value={count === 0 ? 0 : Math.round((count / maxSkillCount) * 100)}
                label={STIMULATION_SKILL_META[skill].labelEn}
                tone={count === 0 ? "amber" : "emerald"}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Modal: Quick Check-In (Age-gated) */}
      {checkinOpen && (
        <Modal
          title={isId ? "Cek Cepat Area Stimulasi" : "Quick Stimulation Check-In"}
          description={
            isId
              ? "Pilih kondisi yang paling menggambarkan 1–2 minggu terakhir (bukan diagnosis)."
              : "Pick what best describes the last 1–2 weeks (not a diagnosis)."
          }
          busy={checkinMutation.isPending}
          onClose={() => setCheckinOpen(false)}
        >
          <div className="space-y-4">
            {data.availableQuestions.map((q) => {
              const current = scores[q.code] ?? 0;
              return (
                <div key={q.code} className="space-y-2 rounded-xl border border-line p-3">
                  <p className="text-sm font-medium text-ink">
                    {isId ? q.labelId : q.labelEn}
                  </p>
                  <p className="text-xs text-ink-subtle">{isId ? q.hintId : q.hintEn}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 0, label: isId ? "Jarang" : "Rarely" },
                      { val: 1, label: isId ? "Kadang" : "Sometimes" },
                      { val: 2, label: isId ? "Sering" : "Often" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() =>
                          setScores((prev) => ({ ...prev, [q.code]: opt.val }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                          current === opt.val
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-line bg-surface-warm text-ink-muted hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <label htmlFor="checkin-notes" className="block text-sm font-medium text-ink">
                {isId ? "Catatan orang tua (opsional)" : "Parent notes (optional)"}
              </label>
              <textarea
                id="checkin-notes"
                rows={2}
                value={checkinNotes}
                onChange={(e) => setCheckinNotes(e.target.value)}
                placeholder={
                  isId
                    ? "Misal: paling sering tidak sabar menjelang jam tidur siang"
                    : "e.g., most impatient right before afternoon nap"
                }
                className="w-full rounded-xl border border-line bg-surface-warm px-3.5 py-2.5 text-sm text-ink focus:border-teal-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCheckinOpen(false)}>
                {isId ? "Batal" : "Cancel"}
              </Button>
              <Button
                loading={checkinMutation.isPending}
                onClick={() => {
                  const responses = data.availableQuestions.map((q) => ({
                    questionCode: q.code,
                    score: scores[q.code] ?? 0,
                  }));
                  checkinMutation.mutate({
                    responses,
                    notes: checkinNotes.trim() || null,
                  });
                }}
              >
                {isId ? "Simpan & Perbarui Misi" : "Save & Update Missions"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Complete Mission & Patience Rating */}
      {completeTarget && (
        <Modal
          title={isId ? "Catat Sesi Stimulasi" : "Log Stimulation Session"}
          description={isId ? completeTarget.titleId : completeTarget.titleEn}
          busy={completeMutation.isPending}
          onClose={() => setCompleteTarget(null)}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">
                {isId
                  ? "Bagaimana respon kesabaran anak hari ini?"
                  : "How calm & patient was your child today?"}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {patienceRatingValues.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRating(val)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      rating === val
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-line bg-surface-warm text-ink-muted hover:text-ink"
                    }`}
                  >
                    {val}/3 ·{" "}
                    {isId ? PATIENCE_RATING_LABELS[val].id : PATIENCE_RATING_LABELS[val].en}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="session-notes" className="block text-sm font-medium text-ink">
                {isId ? "Catatan singkat (opsional)" : "Quick note (optional)"}
              </label>
              <textarea
                id="session-notes"
                rows={2}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder={
                  isId
                    ? "Misal: sudah mau menunggu sampai hitungan 3"
                    : "e.g., waited calmly until the count of 3"
                }
                className="w-full rounded-xl border border-line bg-surface-warm px-3.5 py-2.5 text-sm text-ink focus:border-teal-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCompleteTarget(null)}>
                {isId ? "Batal" : "Cancel"}
              </Button>
              <Button
                loading={completeMutation.isPending}
                onClick={() => completeMutation.mutate(completeTarget)}
              >
                {isId ? "Simpan Sesi" : "Save Session"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
