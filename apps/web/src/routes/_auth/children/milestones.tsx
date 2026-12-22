import type {
  AgeRangeKey,
  ChildMilestoneItem,
  MilestoneDomain,
  MilestonesOverview,
  UpdateMilestoneInput,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Footprints,
  Hand,
  Heart,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import { MilestoneNoteModal } from "../../../components/ui/MilestoneNoteModal";
import { MilestoneProgressBar } from "../../../components/ui/MilestoneProgressBar";
import { CardSkeleton, Skeleton } from "../../../components/ui/Skeleton";
import { useToast } from "../../../components/ui/Toast";
import { apiClient } from "../../../lib/api-client";

const DOMAIN_ICONS: Record<MilestoneDomain, ReactNode> = {
  gross_motor: <Footprints className="h-3.5 w-3.5" aria-hidden="true" />,
  fine_motor: <Hand className="h-3.5 w-3.5" aria-hidden="true" />,
  language: <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  social_emotional: <Heart className="h-3.5 w-3.5" aria-hidden="true" />,
};

const DOMAIN_BADGE_COLORS: Record<MilestoneDomain, string> = {
  gross_motor: "bg-amber-50 text-amber-700 border-amber-200",
  fine_motor: "bg-teal-50 text-teal-800 border-teal-200",
  language: "bg-emerald-50 text-emerald-700 border-emerald-200",
  social_emotional: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function MilestonesPage() {
  const { childId } = useParams<{ childId: string }>();
  const client = useQueryClient();
  const { showToast } = useToast();

  const [selectedAgeRange, setSelectedAgeRange] = useState<AgeRangeKey | null>(null);
  const [editingMilestone, setEditingMilestone] = useState<ChildMilestoneItem | null>(null);

  const key = ["milestones", childId];

  const childQuery = useQuery({
    queryKey: ["child", childId],
    queryFn: () =>
      apiClient
        .get(`api/v1/children/${childId}`)
        .json<{ data: { name: string; dateOfBirth: string } }>(),
  });

  const milestonesQuery = useQuery({
    queryKey: key,
    queryFn: () =>
      apiClient.get(`api/v1/children/${childId}/milestones`).json<{ data: MilestonesOverview }>(),
  });

  const mutation = useMutation({
    mutationFn: ({
      milestoneId,
      input,
    }: {
      milestoneId: string;
      input: UpdateMilestoneInput;
    }) =>
      apiClient
        .patch(`api/v1/children/${childId}/milestones/${milestoneId}`, { json: input })
        .json<{ data: MilestonesOverview }>(),
    onSuccess: async (res) => {
      client.setQueryData(key, res);
      await client.invalidateQueries({ queryKey: ["kpsp", childId] });
      setEditingMilestone(null);
      showToast("Pencatatan milestone berhasil disimpan.", "success");
    },
    onError: () => {
      showToast("Gagal memperbarui milestone. Silakan coba lagi.", "error");
    },
  });

  const data = milestonesQuery.data?.data;
  const child = childQuery.data?.data;

  const activeRange = selectedAgeRange ?? data?.currentAgeRange ?? "0-3";
  const currentGroup = data?.ageGroups.find((g) => g.ageRange === activeRange);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          to={`/children/${childId}`}
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke profil anak
        </Link>
        <Link
          to={`/children/${childId}/kpsp`}
          className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:text-teal-800"
        >
          Skrining KPSP &amp; Red Flags
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Tonggak Perkembangan
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Milestone Perkembangan — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-ink-muted">
            Usia anak: <span className="font-semibold text-ink">{data.childAgeMonths} bulan</span>{" "}
            &middot; Rentang saat ini:{" "}
            <span className="font-semibold text-teal-700">
              {data.ageGroups.find((g) => g.isCurrentAge)?.label ?? ""}
            </span>
          </p>
        )}
      </header>

      {(milestonesQuery.isPending || childQuery.isPending) && (
        <div className="space-y-6">
          <CardSkeleton lines={3} />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <CardSkeleton lines={4} />
        </div>
      )}

      {(milestonesQuery.isError || childQuery.isError) && (
        <EmptyState
          title="Data milestone gagal dimuat."
          action={
            <Button
              onClick={() => {
                void milestonesQuery.refetch();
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
          {/* Card 1: Ringkasan & Progres Perkembangan */}
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Ringkasan Capaian Tumbuh Kembang
                </h2>
                <p className="mt-1 text-sm text-ink-muted tabular-nums">
                  {data.summary.totalAchieved} dari {data.summary.totalMilestones} kemampuan
                  tercapai ({data.summary.overallPercentage}%)
                </p>
              </div>
              <Badge variant="teal">{data.summary.overallPercentage}%</Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <MilestoneProgressBar
                label={data.summary.byDomain.gross_motor.label}
                achieved={data.summary.byDomain.gross_motor.achieved}
                total={data.summary.byDomain.gross_motor.total}
                percentage={data.summary.byDomain.gross_motor.percentage}
                icon={DOMAIN_ICONS.gross_motor}
              />
              <MilestoneProgressBar
                label={data.summary.byDomain.fine_motor.label}
                achieved={data.summary.byDomain.fine_motor.achieved}
                total={data.summary.byDomain.fine_motor.total}
                percentage={data.summary.byDomain.fine_motor.percentage}
                icon={DOMAIN_ICONS.fine_motor}
              />
              <MilestoneProgressBar
                label={data.summary.byDomain.language.label}
                achieved={data.summary.byDomain.language.achieved}
                total={data.summary.byDomain.language.total}
                percentage={data.summary.byDomain.language.percentage}
                icon={DOMAIN_ICONS.language}
              />
              <MilestoneProgressBar
                label={data.summary.byDomain.social_emotional.label}
                achieved={data.summary.byDomain.social_emotional.achieved}
                total={data.summary.byDomain.social_emotional.total}
                percentage={data.summary.byDomain.social_emotional.percentage}
                icon={DOMAIN_ICONS.social_emotional}
              />
            </div>
          </Card>

          {/* Compact age range selector */}
          <section aria-label="Pilih Kelompok Usia" className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Pilih Kelompok Usia
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.ageGroups.map((g) => {
                const isActive = g.ageRange === activeRange;
                return (
                  <button
                    key={g.ageRange}
                    type="button"
                    onClick={() => setSelectedAgeRange(g.ageRange)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      isActive
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                        : "border-line bg-surface text-ink-muted hover:border-teal-300 hover:text-ink"
                    }`}
                  >
                    <span>{g.label}</span>
                    {g.isCurrentAge && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          isActive ? "bg-teal-800 text-teal-100" : "bg-teal-50 text-teal-800"
                        }`}
                      >
                        Kini
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                        g.percentage === 100
                          ? isActive
                            ? "bg-emerald-500 text-white"
                            : "bg-emerald-50 text-emerald-700"
                          : isActive
                            ? "bg-teal-700 text-white"
                            : "bg-surface-muted text-ink-subtle"
                      }`}
                    >
                      {g.percentage === 100 ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        `${g.achievedCount}/${g.totalCount}`
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Card 2: Checklist Milestone Rentang Usia Aktif */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Daftar Milestone — {currentGroup?.label}
                </h2>
                <p className="text-xs text-ink-subtle">
                  Berdasarkan acuan standar Kemenkes RI Buku KIA / KPSP &amp; CDC
                </p>
              </div>
              <Badge variant="teal">
                {currentGroup?.achievedCount} dari {currentGroup?.totalCount} tercapai
              </Badge>
            </div>

            {!currentGroup?.milestones.length && (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Belum ada milestone pada rentang usia ini."
              />
            )}

            <div className="space-y-3">
              {currentGroup?.milestones.map((m) => (
                <article
                  key={m.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    m.achieved ? "border-teal-200 bg-teal-50/40" : "border-line bg-surface"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      disabled={mutation.isPending}
                      onClick={() => {
                        const nextAchieved = !m.achieved;
                        mutation.mutate({
                          milestoneId: m.id,
                          input: {
                            achieved: nextAchieved,
                            achievedDate: nextAchieved
                              ? new Intl.DateTimeFormat("en-CA", {
                                  timeZone: "Asia/Jakarta",
                                  year: "numeric",
                                  month: "2-digit",
                                  day: "2-digit",
                                }).format(new Date())
                              : null,
                            notes: m.notes,
                          },
                        });
                      }}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-50 ${
                        m.achieved
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-line-strong bg-surface-warm hover:border-teal-400"
                      }`}
                      aria-label={`Tandai ${m.title} ${m.achieved ? "belum tercapai" : "sudah tercapai"}`}
                    >
                      {m.achieved && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            DOMAIN_BADGE_COLORS[m.domain]
                          }`}
                        >
                          {DOMAIN_ICONS[m.domain]}
                          <span>{data.summary.byDomain[m.domain].label}</span>
                        </span>
                        <h3 className="text-sm font-bold text-ink">{m.title}</h3>
                      </div>

                      <p className="text-xs leading-relaxed text-ink-muted">{m.description}</p>

                      {m.achieved && (m.achievedDate || m.notes) && (
                        <div className="mt-2 space-y-1 rounded-xl bg-teal-50/70 px-3 py-2 text-xs text-teal-800">
                          {m.achievedDate && (
                            <p className="tabular-nums">
                              <span className="font-semibold">Tercapai pada:</span> {m.achievedDate}
                            </p>
                          )}
                          {m.notes && <p className="italic text-ink-muted">&ldquo;{m.notes}&rdquo;</p>}
                        </div>
                      )}

                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingMilestone(m)}
                          className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                        >
                          {m.achieved ? "Ubah Tanggal / Catatan" : "+ Catat Detail"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Card>
        </>
      )}

      {editingMilestone && (
        <MilestoneNoteModal
          milestone={editingMilestone}
          busy={mutation.isPending}
          onSave={(input) => mutation.mutate({ milestoneId: editingMilestone.id, input })}
          onClose={() => setEditingMilestone(null)}
        />
      )}
    </div>
  );
}
