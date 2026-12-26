import {
  AGE_RANGE_DETAILS,
  type AiGeneratedActivity,
  type CreatePlayLogInput,
  DOMAIN_LABELS,
  type MilestoneDomain,
  PLAY_REACTION_LABELS,
  type PlayActivity,
  type PlayOverview,
  type PlayReaction,
  ageRangeKeys,
  milestoneDomains,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Blocks,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gamepad2,
  Heart,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Input } from "../../../components/ui/Input";
import { Modal } from "../../../components/ui/Modal";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { AiAccessGate } from "../../../features/ai-access/components/AiAccessGate";
import {
  createPlayLogApi,
  deletePlayLogApi,
  generateAiPlayApi,
  getPlayOverviewApi,
  updatePlayPreferencesApi,
} from "../../../features/play/api";
import { apiClient } from "../../../lib/api-client";

const DOMAIN_EN_LABELS: Record<MilestoneDomain, string> = {
  gross_motor: "Gross Motor",
  fine_motor: "Fine Motor",
  language: "Language",
  social_emotional: "Social-Emotional",
};

const DOMAIN_BADGE_VARIANT: Record<MilestoneDomain, "amber" | "teal" | "emerald" | "rose"> = {
  gross_motor: "amber",
  fine_motor: "teal",
  language: "emerald",
  social_emotional: "rose",
};

function domainBadgeClass(variant: "amber" | "teal" | "emerald" | "rose"): string {
  if (variant === "amber") return "border-amber-200 bg-amber-50 text-amber-700";
  if (variant === "emerald") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (variant === "rose") return "border-rose-200 bg-rose-50 text-rose-700";
  return "border-teal-200 bg-teal-50 text-teal-800";
}

function ActivityCard({
  activity,
  isId,
  busy,
  onLog,
}: {
  activity: PlayActivity;
  isId: boolean;
  busy: boolean;
  onLog: (input: CreatePlayLogInput) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const title = isId ? activity.titleId : activity.titleEn;
  const summary = isId ? activity.summaryId : activity.summaryEn;
  const steps = isId ? activity.stepsId : activity.stepsEn;
  const materials = isId ? activity.materialsId : activity.materialsEn;
  const why = isId ? activity.whyItMattersId : activity.whyItMattersEn;
  const domainLabel = isId ? DOMAIN_LABELS[activity.domain] : DOMAIN_EN_LABELS[activity.domain];

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${domainBadgeClass(DOMAIN_BADGE_VARIANT[activity.domain])}`}
          >
            {domainLabel}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-subtle tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {activity.durationMinutes} {isId ? "mnt" : "min"}
          </span>
        </div>

        <div>
          <h3 className="text-base font-bold text-ink">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">{summary}</p>
        </div>

        <p className="rounded-xl bg-surface-warm px-3 py-2 text-xs text-ink-muted">
          <span className="font-semibold text-ink">{isId ? "Alat: " : "Items: "}</span>
          {materials}
        </p>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              {isId ? "Tutup langkah" : "Hide steps"}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              {isId ? "Lihat 3 langkah bermain" : "View 3 simple steps"}
            </>
          )}
        </button>

        {expanded && (
          <div className="space-y-3 border-t border-line pt-3 text-xs">
            <ol className="list-decimal space-y-1.5 pl-4 text-ink-muted">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="rounded-xl border border-teal-200/60 bg-teal-50/50 px-3 py-2 text-teal-800">
              <span className="font-semibold">
                {isId ? "Mengapa penting: " : "Why it matters: "}
              </span>
              {why}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
        {(["tried", "loved", "retry"] as PlayReaction[]).map((reaction) => (
          <button
            key={reaction}
            type="button"
            disabled={busy}
            onClick={() =>
              onLog({
                activityId: activity.id,
                customTitle: title,
                domain: activity.domain,
                reaction,
                durationMinutes: activity.durationMinutes,
              })
            }
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              reaction === "loved"
                ? "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                : reaction === "retry"
                  ? "border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100"
                  : "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            {reaction === "loved" ? (
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            ) : reaction === "retry" ? (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="truncate">
              {isId ? PLAY_REACTION_LABELS[reaction].id : PLAY_REACTION_LABELS[reaction].en}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export default function PlayPage() {
  const { childId } = useParams<{ childId: string }>();
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();

  const [activeTab, setActiveTab] = useState<"catalog" | "history" | "settings">("catalog");
  const [filterAge, setFilterAge] = useState<string>("current");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [showAiModal, setShowAiModal] = useState(false);
  const [materialsInput, setMaterialsInput] = useState("");
  const [aiResult, setAiResult] = useState<AiGeneratedActivity | null>(null);
  const [aiError, setAiError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);

  const queryKey = ["play", childId];

  const childQuery = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });

  const playQuery = useQuery({
    queryKey,
    queryFn: () => getPlayOverviewApi(childId ?? ""),
    enabled: !!childId,
  });

  const logMutation = useMutation({
    mutationFn: (input: CreatePlayLogInput) => createPlayLogApi(childId ?? "", input),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setErrorMsg("");
      setFeedback(
        isId ? "Sesi bermain berhasil dicatat." : "Play session logged.",
      );
      setAiResult(null);
      setShowAiModal(false);
    },
    onError: () => {
      setFeedback("");
      setErrorMsg(
        isId ? "Gagal mencatat sesi bermain." : "Failed to log play session.",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (logId: string) => deletePlayLogApi(childId ?? "", logId),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setDeleteLogId(null);
      setFeedback(isId ? "Riwayat bermain dihapus." : "Play log deleted.");
    },
    onError: () => {
      setDeleteLogId(null);
      setErrorMsg(isId ? "Gagal menghapus riwayat." : "Failed to delete play log.");
    },
  });

  const prefMutation = useMutation({
    mutationFn: (input: { dailyTelegramPlay?: boolean; screenTimeLimitMinutes?: number }) =>
      updatePlayPreferencesApi(childId ?? "", input),
    onSuccess: (res) => {
      client.setQueryData(queryKey, res);
      setFeedback(isId ? "Preferensi bermain diperbarui." : "Play preferences updated.");
    },
    onError: () => {
      setErrorMsg(isId ? "Gagal menyimpan preferensi." : "Failed to save preferences.");
    },
  });

  const aiMutation = useMutation({
    mutationFn: (materials: string[]) => generateAiPlayApi(childId ?? "", { materials }),
    onSuccess: (res) => {
      setAiResult(res.data);
      setAiError("");
    },
    onError: () => {
      setAiError(
        isId
          ? "Generator AI belum tersedia (periksa DEEPSEEK_API_KEY di server). Anda tetap dapat memakai 36 kartu bermain terkurasi di halaman ini."
          : "AI Generator is unavailable right now (check DEEPSEEK_API_KEY on server). You can still use all 36 curated play cards on this page.",
      );
    },
  });

  const data: PlayOverview | undefined = playQuery.data?.data;
  const child = childQuery.data?.data;

  const filteredCatalog = Array.isArray(data?.catalog)
    ? data.catalog.filter((item) => {
        const matchAge =
          filterAge === "all"
            ? true
            : filterAge === "current"
              ? item.ageRange === data.ageRange
              : item.ageRange === filterAge;
        const matchDomain = filterDomain === "all" || item.domain === filterDomain;
        return matchAge && matchDomain;
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          to={`/children/${childId}`}
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isId ? "Profil anak" : "Back to child"}
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/children/${childId}/play/bank`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal-300 hover:bg-surface-warm"
          >
            <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
            {isId ? "Bank Soal & Cerita" : "Content Bank"}
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setAiError("");
              setAiResult(null);
              setShowAiModal(true);
            }}
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            {isId ? "Ide Main AI" : "AI Play Idea"}
          </Button>
        </div>
      </div>

      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          {isId ? "Stimulasi & Belajar" : "Play & Learn"}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {isId ? "Bermain & Belajar" : "Play & Learn"} — {child?.name ?? "…"}
        </h1>
        {data && (
          <p className="text-sm text-ink-muted">
            {isId ? "Usia" : "Age"}:{" "}
            <span className="font-semibold text-ink">
              {data.childAgeMonths} {isId ? "bulan" : "months"}
            </span>{" "}
            &middot; {AGE_RANGE_DETAILS[data.ageRange].label}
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

      {(playQuery.isPending || childQuery.isPending) && (
        <div className="space-y-6">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <div className="grid gap-6 md:grid-cols-3">
            <CardSkeleton lines={3} />
            <CardSkeleton lines={3} />
            <CardSkeleton lines={3} />
          </div>
        </div>
      )}

      {(playQuery.isError || childQuery.isError) && (
        <EmptyState
          title={isId ? "Gagal memuat Play & Learn." : "Unable to load Play & Learn."}
          action={
            <Button
              onClick={() => {
                void playQuery.refetch();
                void childQuery.refetch();
              }}
            >
              {isId ? "Coba lagi" : "Retry"}
            </Button>
          }
        />
      )}

      {data && (
        <>
          {/* Calm Weekly Summary Strip (no streak shaming) */}
          <section
            aria-label={isId ? "Ringkasan Minggu Ini" : "Weekly Calm Summary"}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink tabular-nums">
                  {data.weeklySummary.sessionsCount}{" "}
                  {isId ? "sesi bermain minggu ini" : "play sessions this week"}
                  {data.weeklySummary.totalMinutes > 0 && (
                    <span className="ml-1.5 font-normal text-ink-muted">
                      ({data.weeklySummary.totalMinutes} {isId ? "menit" : "min"})
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-subtle">
                  {data.weeklySummary.topDomains.length > 0
                    ? `${isId ? "Fokus utama: " : "Top focus: "}${data.weeklySummary.topDomains
                        .map((d) => (isId ? DOMAIN_LABELS[d] : DOMAIN_EN_LABELS[d]))
                        .join(" · ")}`
                    : isId
                      ? "Tanpa tekanan streak — mulai pelan kapan pun sempat."
                      : "No streak pressure — play gently whenever you can."}
                </p>
              </div>
            </div>
            <Badge variant={data.isUnderTwo ? "warning" : "teal"}>
              {data.isUnderTwo
                ? isId
                  ? "Rekomendasi WHO: Tanpa layar (<2 thn)"
                  : "WHO: Screen-free (<2 yrs)"
                : isId
                  ? `Batas game: ${data.preferences.screenTimeLimitMinutes} mnt`
                  : `Game limit: ${data.preferences.screenTimeLimitMinutes} min`}
            </Badge>
          </section>

          {/* Under-2 WHO screen-free gentle note */}
          {data.isUnderTwo && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                {isId
                  ? "Sesuai anjuran WHO & IDAI, anak di bawah 24 bulan sebaiknya tidak diberi screen time. Gunakan kartu aktivitas offline di bawah bersama si kecil."
                  : "Per WHO & IDAI guidance, children under 24 months thrive best screen-free. Use the offline parent-guided play cards below together."}
              </p>
            </div>
          )}

          {/* Today's Recommended Playbook (3 cards) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                {isId ? "Rekomendasi Main Hari Ini" : "Today's Playbook"}
              </h2>
              <span className="text-xs text-ink-subtle">
                {isId
                  ? "Dipilih otomatis sesuai usia & milestone yang belum tercapai"
                  : "Tailored to age & unachieved milestones"}
              </span>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {data.recommended.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  isId={isId}
                  busy={logMutation.isPending}
                  onLog={(input) => logMutation.mutate(input)}
                />
              ))}
            </div>
          </section>

          {/* Interactive Kid Mode Entry Strip (Mini-Games & Stories) */}
          <section className="grid gap-4 sm:grid-cols-2">
            <Link
              to={`/children/${childId}/play/games`}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm transition-colors hover:border-teal-300 hover:bg-teal-50/40"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Gamepad2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {isId ? "Mini-Game Tenang (2–5 Thn)" : "Gentle Mini-Games (Ages 2–5)"}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isId
                      ? "Tebak Suara & Memory Match · Soft Timer + Parent Gate"
                      : "Sound Quiz & Memory Match · Soft Timer + Parent Gate"}
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-teal-700 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              to={`/children/${childId}/play/stories`}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm transition-colors hover:border-teal-300 hover:bg-teal-50/40"
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {isId ? "Cerita Interaktif Pendek" : "Interactive Short Stories"}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isId
                      ? "4 buku cerita dwibahasa ID/EN + pertanyaan diskusi"
                      : "4 bilingual ID/EN stories + parent discussion prompts"}
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-teal-700 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </section>

          {/* Bottom Explorer: All Catalog | Play History | Preferences */}
          <Card className="space-y-4">
            <div className="flex gap-1 rounded-xl border border-line bg-surface-warm p-1">
              {(
                [
                  { id: "catalog", label: isId ? "Semua Aktivitas" : "All Activities" },
                  {
                    id: "history",
                    label: `${isId ? "Riwayat" : "History"} (${data.recentLogs.length})`,
                  },
                  { id: "settings", label: isId ? "Pengaturan" : "Settings" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-surface text-teal-800 shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "catalog" && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label={isId ? "Filter usia" : "Filter age"}
                    value={filterAge}
                    onChange={(e) => setFilterAge(e.target.value)}
                    className="rounded-xl border border-line bg-surface-warm px-3 py-2 text-xs font-semibold text-ink focus:border-teal-500 focus:outline-none"
                  >
                    <option value="current">
                      {isId ? "Usia Saat Ini" : "Current Age"} ({AGE_RANGE_DETAILS[data.ageRange].label})
                    </option>
                    <option value="all">{isId ? "Semua Usia (0–5 Thn)" : "All Ages (0–5 Yrs)"}</option>
                    {ageRangeKeys.map((k) => (
                      <option key={k} value={k}>
                        {AGE_RANGE_DETAILS[k].label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={isId ? "Filter domain" : "Filter domain"}
                    value={filterDomain}
                    onChange={(e) => setFilterDomain(e.target.value)}
                    className="rounded-xl border border-line bg-surface-warm px-3 py-2 text-xs font-semibold text-ink focus:border-teal-500 focus:outline-none"
                  >
                    <option value="all">{isId ? "Semua Domain" : "All Domains"}</option>
                    {milestoneDomains.map((d) => (
                      <option key={d} value={d}>
                        {isId ? DOMAIN_LABELS[d] : DOMAIN_EN_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredCatalog.length === 0 ? (
                  <EmptyState
                    icon={<Blocks className="h-5 w-5" />}
                    title={isId ? "Belum ada aktivitas untuk filter ini." : "No activities match this filter."}
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredCatalog.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-warm/50 p-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${domainBadgeClass(DOMAIN_BADGE_VARIANT[item.domain])}`}
                            >
                              {isId ? DOMAIN_LABELS[item.domain] : DOMAIN_EN_LABELS[item.domain]}
                            </span>
                            <span className="text-[11px] text-ink-subtle">
                              {AGE_RANGE_DETAILS[item.ageRange].label} · {item.durationMinutes}{" "}
                              {isId ? "mnt" : "min"}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-ink">
                            {isId ? item.titleId : item.titleEn}
                          </h3>
                          <p className="text-xs text-ink-muted">
                            {isId ? item.summaryId : item.summaryEn}
                          </p>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={logMutation.isPending}
                            onClick={() =>
                              logMutation.mutate({
                                activityId: item.id,
                                customTitle: isId ? item.titleId : item.titleEn,
                                domain: item.domain,
                                reaction: "tried",
                                durationMinutes: item.durationMinutes,
                              })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {isId ? "Catat Dicoba" : "Log as Tried"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "history" &&
              (data.recentLogs.length === 0 ? (
                <EmptyState
                  icon={<Blocks className="h-5 w-5" />}
                  title={isId ? "Belum ada riwayat bermain." : "No play sessions logged yet."}
                  description={
                    isId
                      ? "Tekan 'Sudah Dicoba' pada kartu aktivitas untuk mencatat sesi bermain pertama."
                      : "Tap 'Tried' on any play card above to log your first session."
                  }
                />
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{log.customTitle}</span>
                          <Badge
                            variant={
                              log.reaction === "loved"
                                ? "danger"
                                : log.reaction === "retry"
                                  ? "warning"
                                  : "success"
                            }
                          >
                            {isId
                              ? PLAY_REACTION_LABELS[log.reaction].id
                              : PLAY_REACTION_LABELS[log.reaction].en}
                          </Badge>
                        </div>
                        <p className="text-xs text-ink-subtle tabular-nums">
                          {isId ? DOMAIN_LABELS[log.domain] : DOMAIN_EN_LABELS[log.domain]} ·{" "}
                          {log.durationMinutes} {isId ? "mnt" : "min"} ·{" "}
                          {new Date(log.playedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteLogId(log.id)}
                        aria-label={isId ? "Hapus riwayat" : "Delete log"}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ))}

            {activeTab === "settings" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-surface-warm p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {isId ? "Pengingat Ide Main Harian (Telegram)" : "Daily Play Tip (Telegram)"}
                    </p>
                    <p className="text-xs text-ink-subtle">
                      {isId
                        ? "Terima 1 ide main 10 menit per hari lewat perintah /play atau pengingat."
                        : "Opt in to 1 calm 10-minute play idea per day via Telegram."}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={data.preferences.dailyTelegramPlay}
                    disabled={prefMutation.isPending}
                    onClick={() =>
                      prefMutation.mutate({
                        dailyTelegramPlay: !data.preferences.dailyTelegramPlay,
                      })
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                      data.preferences.dailyTelegramPlay ? "bg-teal-600" : "bg-line-strong"
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
                        data.preferences.dailyTelegramPlay ? "translate-x-5" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-warm p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {isId ? "Batas Soft Timer Mini-Game" : "Soft Mini-Game Timer Limit"}
                    </p>
                    <p className="text-xs text-ink-subtle">
                      {isId
                        ? "Setelah waktu habis, layar istirahat lembut akan muncul."
                        : "A calm break screen appears softly once the timer ends."}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {[5, 10, 15].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        disabled={prefMutation.isPending}
                        onClick={() => prefMutation.mutate({ screenTimeLimitMinutes: mins })}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          data.preferences.screenTimeLimitMinutes === mins
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-line bg-surface text-ink-muted hover:text-ink"
                        }`}
                      >
                        {mins} {isId ? "mnt" : "min"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      {/* AI Activity Generator Modal */}
      {showAiModal && (
        <Modal
          title={isId ? "Generator Ide Main AI" : "AI Activity Generator"}
          description={
            isId
              ? "Masukkan barang yang ada di rumah (pisahkan dengan koma) untuk mendapatkan 1 ide main aman sesuai usia."
              : "List everyday items at home (comma-separated) for 1 safe age-appropriate activity."
          }
          busy={aiMutation.isPending}
          onClose={() => setShowAiModal(false)}
        >
          <AiAccessGate feature="play_ai">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const materials = materialsInput
                  .split(",")
                  .map((m) => m.trim())
                  .filter(Boolean);
                if (!materials.length) return;
                aiMutation.mutate(materials);
              }}
            >
              <Input
                id="ai-materials"
                label={isId ? "Barang di rumah" : "Household items"}
                placeholder={isId ? "Contoh: kardus, bola, sendok kayu" : "e.g. cardboard box, ball, wooden spoon"}
                required
                value={materialsInput}
                onChange={(e) => setMaterialsInput(e.target.value)}
              />
              {aiError && (
                <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {aiError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button type="submit" loading={aiMutation.isPending}>
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  {isId ? "Buat Ide Main" : "Generate Idea"}
                </Button>
              </div>
            </form>
          </AiAccessGate>

          {aiResult && (
            <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-ink">
                  {isId ? aiResult.titleId : aiResult.titleEn}
                </h3>
                <Badge variant="teal">{aiResult.durationMinutes} min</Badge>
              </div>
              <ol className="list-decimal space-y-1 pl-4 text-xs text-ink-muted">
                {(isId ? aiResult.stepsId : aiResult.stepsEn).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isId ? aiResult.safetyNoteId : aiResult.safetyNoteEn}</span>
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  loading={logMutation.isPending}
                  onClick={() =>
                    logMutation.mutate({
                      activityId: null,
                      customTitle: isId ? aiResult.titleId : aiResult.titleEn,
                      domain: aiResult.domain,
                      reaction: "tried",
                      durationMinutes: aiResult.durationMinutes,
                      notes: `AI items: ${aiResult.materials.join(", ")}`,
                    })
                  }
                >
                  {isId ? "Simpan ke Riwayat Main" : "Log This Activity"}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      <ConfirmationDialog
        open={!!deleteLogId}
        title={isId ? "Hapus riwayat bermain?" : "Delete play log?"}
        description={isId ? "Catatan sesi ini akan dihapus." : "This session log will be removed."}
        confirmLabel={isId ? "Hapus" : "Delete"}
        variant="danger"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteLogId(null)}
        onConfirm={() => {
          if (deleteLogId) deleteMutation.mutate(deleteLogId);
        }}
      />
    </div>
  );
}
