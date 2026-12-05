import type {
  AgeRangeKey,
  ChildMilestoneItem,
  MilestoneDomain,
  MilestonesOverview,
  UpdateMilestoneInput,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ChildSelector } from "../../../components/ui/ChildSelector";
import { MilestoneNoteModal } from "../../../components/ui/MilestoneNoteModal";
import { MilestoneProgressBar } from "../../../components/ui/MilestoneProgressBar";
import { Button, Card } from "../../../components/ui/VaccinationPrimitives";
import { apiClient } from "../../../lib/api-client";

const DOMAIN_ICONS: Record<MilestoneDomain, string> = {
  gross_motor: "🏃",
  fine_motor: "✋",
  language: "🗣️",
  social_emotional: "😊",
};

const DOMAIN_BADGE_COLORS: Record<MilestoneDomain, string> = {
  gross_motor: "bg-orange-50 text-orange-700 border-orange-200",
  fine_motor: "bg-indigo-50 text-indigo-700 border-indigo-200",
  language: "bg-teal-50 text-teal-700 border-teal-200",
  social_emotional: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function MilestonesPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const client = useQueryClient();

  const [selectedAgeRange, setSelectedAgeRange] = useState<AgeRangeKey | null>(null);
  const [editingMilestone, setEditingMilestone] = useState<ChildMilestoneItem | null>(null);
  const [feedback, setFeedback] = useState("");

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
      setFeedback("Pencatatan milestone berhasil disimpan.");
    },
    onError: () => {
      setFeedback("Gagal memperbarui milestone. Silakan coba lagi.");
    },
  });

  const data = milestonesQuery.data?.data;
  const child = childQuery.data?.data;

  // Active age group
  const activeRange = selectedAgeRange ?? data?.currentAgeRange ?? "0-3";
  const currentGroup = data?.ageGroups.find((g) => g.ageRange === activeRange);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4">
      {/* Global Child Selector */}
      <ChildSelector onChange={(id) => navigate(`/children/${id}/milestones`)} />

      {/* Header */}
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-teal-700">
          <Link to={`/children/${childId}`} className="hover:underline">
            &larr; Kembali ke profil anak
          </Link>
          <span className="text-gray-300">|</span>
          <Link to={`/children/${childId}/kpsp`} className="hover:underline">
            Skrining KPSP &amp; Red Flags &rarr;
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">
          Milestone Perkembangan — {child?.name ?? "Memuat anak…"}
        </h1>
        {data && (
          <p className="text-sm text-gray-600">
            Usia anak:{" "}
            <span className="font-semibold text-gray-900">{data.childAgeMonths} bulan</span>{" "}
            &middot; Rentang saat ini:{" "}
            <span className="font-semibold text-teal-700">
              {data.ageGroups.find((g) => g.isCurrentAge)?.label ?? ""}
            </span>
          </p>
        )}
      </header>

      {feedback && (
        <div className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">{feedback}</div>
      )}

      {(milestonesQuery.isPending || childQuery.isPending) && (
        <p className="text-sm text-gray-500">Memuat data milestone perkembangan…</p>
      )}

      {(milestonesQuery.isError || childQuery.isError) && (
        <Card>
          <p role="alert" className="text-sm text-red-600">
            Data milestone gagal dimuat.
          </p>
          <Button
            onClick={() => {
              void milestonesQuery.refetch();
              void childQuery.refetch();
            }}
          >
            Coba lagi
          </Button>
        </Card>
      )}

      {data && (
        <>
          {/* Card 1: Ringkasan & Progres Perkembangan */}
          <Card>
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    Ringkasan Capaian Tumbuh Kembang
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {data.summary.totalAchieved} dari {data.summary.totalMilestones} kemampuan
                    tercapai ({data.summary.overallPercentage}%)
                  </p>
                </div>
                <Link
                  to={`/children/${childId}/kpsp`}
                  className="inline-flex items-center rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Skrining KPSP &amp; Red Flags &rarr;
                </Link>
              </div>

              {/* 4 Domain Progress Meters */}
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
            </div>
          </Card>

          {/* Card 2: Pemilihan Rentang Usia */}
          <Card>
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-gray-900">Pilih Kelompok Usia</h2>
              <div className="flex flex-wrap gap-2">
                {data.ageGroups.map((g) => {
                  const isActive = g.ageRange === activeRange;
                  return (
                    <button
                      key={g.ageRange}
                      type="button"
                      onClick={() => {
                        setSelectedAgeRange(g.ageRange);
                        setFeedback("");
                      }}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                        isActive
                          ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                          : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      <span>{g.label}</span>
                      {g.isCurrentAge && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            isActive ? "bg-teal-800 text-teal-100" : "bg-teal-100 text-teal-800"
                          }`}
                        >
                          Kini
                        </span>
                      )}
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                          g.percentage === 100
                            ? isActive
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-100 text-emerald-800"
                            : isActive
                              ? "bg-teal-700 text-white"
                              : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {g.percentage === 100 ? "✓" : `${g.achievedCount}/${g.totalCount}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Card 3: Checklist Milestone Rentang Usia Aktif */}
          <Card>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    Daftar Milestone — {currentGroup?.label}
                  </h2>
                  <p className="text-xs text-gray-500">
                    Berdasarkan acuan standar Kemenkes RI Buku KIA / KPSP & CDC
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                  {currentGroup?.achievedCount} dari {currentGroup?.totalCount} tercapai
                </span>
              </div>

              {!currentGroup?.milestones.length && (
                <p className="text-sm text-gray-500">Belum ada milestone pada rentang usia ini.</p>
              )}

              <div className="space-y-4">
                {currentGroup?.milestones.map((m) => (
                  <article
                    key={m.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      m.achieved ? "border-teal-200 bg-teal-50/20" : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox toggle */}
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
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition-colors ${
                          m.achieved
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-gray-300 bg-gray-50 hover:bg-gray-100"
                        }`}
                        aria-label={`Tandai ${m.title} ${m.achieved ? "belum tercapai" : "sudah tercapai"}`}
                      >
                        {m.achieved ? "✓" : ""}
                      </button>

                      {/* Content */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              DOMAIN_BADGE_COLORS[m.domain]
                            }`}
                          >
                            <span>{DOMAIN_ICONS[m.domain]}</span>
                            <span>{data.summary.byDomain[m.domain].label}</span>
                          </span>
                          <h3
                            className={`text-sm font-bold ${
                              m.achieved ? "text-gray-900" : "text-gray-800"
                            }`}
                          >
                            {m.title}
                          </h3>
                        </div>

                        <p className="text-xs text-gray-600 leading-relaxed">{m.description}</p>

                        {/* Achieved details */}
                        {m.achieved && (
                          <div className="mt-2 space-y-1 rounded-lg bg-teal-50/60 p-2.5 text-xs text-teal-900">
                            {m.achievedDate && (
                              <p>
                                <span className="font-semibold">Tercapai pada:</span>{" "}
                                {m.achievedDate}
                              </p>
                            )}
                            {m.notes && (
                              <p className="italic text-gray-700">&ldquo;{m.notes}&rdquo;</p>
                            )}
                          </div>
                        )}

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingMilestone(m)}
                            className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                          >
                            {m.achieved ? "Ubah Tanggal / Catatan" : "+ Catat Detail"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </Card>
        </>
      )}

      {/* Detail / Note Modal */}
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
