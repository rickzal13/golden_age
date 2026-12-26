import {
  AI_FEATURE_LABELS,
  AI_STATUS_LABELS,
  type AdminAiAccessUserRow,
  type AdminReviewStatus,
  type AiAccessStatus,
  type AiFeature,
  aiFeatures,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import { CardSkeleton } from "../../../components/ui/Skeleton";
import {
  getMyAiAccessApi,
  listAdminAiAccessApi,
  reviewAdminAiAccessApi,
} from "../../../features/ai-access/api";
import { statusBadgeVariant } from "../../../features/ai-access/components/AiAccessGate";

type FilterStatus = "pending" | "approved" | "all";

export default function AdminAiAccessPage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();

  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const meQuery = useQuery({
    queryKey: ["ai-access-me"],
    queryFn: getMyAiAccessApi,
  });

  const isSuperAdmin = meQuery.data?.data?.isSuperAdmin === true;

  const listQuery = useQuery({
    queryKey: ["admin-ai-access", filter, search],
    queryFn: () => listAdminAiAccessApi({ status: filter, q: search }),
    enabled: isSuperAdmin,
  });

  const allQuery = useQuery({
    queryKey: ["admin-ai-access", "all", ""],
    queryFn: () => listAdminAiAccessApi({ status: "all" }),
    enabled: isSuperAdmin,
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: {
      userId: string;
      feature: AiFeature;
      status: AdminReviewStatus;
      adminNote?: string;
    }) =>
      reviewAdminAiAccessApi(vars.userId, vars.feature, {
        status: vars.status,
        adminNote: vars.adminNote,
      }),
    onSuccess: async (_res, vars) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin-ai-access"] }),
        client.invalidateQueries({ queryKey: ["ai-access-me"] }),
      ]);
      setErrorMsg("");
      setFeedback(
        isId
          ? `Status ${AI_FEATURE_LABELS[vars.feature].id} diperbarui menjadi ${AI_STATUS_LABELS[vars.status].id}.`
          : `Updated ${AI_FEATURE_LABELS[vars.feature].en} to ${AI_STATUS_LABELS[vars.status].en}.`,
      );
    },
    onError: () => {
      setFeedback("");
      setErrorMsg(
        isId ? "Gagal memperbarui status akses AI." : "Failed to update AI access status.",
      );
    },
  });

  if (meQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6 lg:p-8">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
        <Card className="space-y-4 text-center">
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title={isId ? "Akses khusus Super Admin" : "Super Admin access required"}
            description={
              isId
                ? "Halaman ini hanya dapat dibuka oleh akun yang terdaftar di SUPER_ADMIN_EMAILS."
                : "This page is only accessible to accounts listed in SUPER_ADMIN_EMAILS."
            }
          />
          <div className="flex justify-center">
            <Link
              to="/dashboard"
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {isId ? "Kembali ke Dashboard" : "Back to Dashboard"}
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const allRows: AdminAiAccessUserRow[] = allQuery.data?.data ?? [];
  const pendingCount = allRows.filter(
    (r) =>
      r.features.play_ai.status === "pending" || r.features.telegram_ai.status === "pending",
  ).length;
  const approvedCount = allRows.filter(
    (r) =>
      !r.isSuperAdmin &&
      (r.features.play_ai.status === "approved" ||
        r.features.telegram_ai.status === "approved"),
  ).length;

  const rows: AdminAiAccessUserRow[] = listQuery.data?.data ?? [];

  const filterTabs: Array<{ id: FilterStatus; label: string }> = [
    { id: "all", label: isId ? "Semua" : "All" },
    { id: "pending", label: isId ? `Menunggu (${pendingCount})` : `Pending (${pendingCount})` },
    { id: "approved", label: isId ? `Disetujui (${approvedCount})` : `Approved (${approvedCount})` },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Super Admin
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {isId ? "Approval Akses Fitur AI" : "AI Feature Access Approval"}
        </h1>
        <p className="text-sm text-ink-muted">
          {isId
            ? "Kelola izin akses Play & Bank Soal AI serta Asisten AI Telegram secara terpisah untuk setiap akun."
            : "Approve, reject, or revoke Play & Content Bank AI and Telegram AI access independently for each user."}
        </p>
      </header>

      {/* Summary pills */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs font-medium text-ink-subtle">
            {isId ? "Menunggu Approval" : "Pending"}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">{pendingCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-ink-subtle">
            {isId ? "User Disetujui" : "Approved Users"}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{approvedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-ink-subtle">
            {isId ? "Total Pengguna" : "Total Users"}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{allRows.length}</p>
        </Card>
      </div>

      {feedback && (
        <output className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </output>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}

      {/* Filter & Search bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "border border-line bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isId ? "Cari nama atau email…" : "Search name or email…"}
            className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>

      {/* User list */}
      {listQuery.isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title={isId ? "Tidak ada pengguna di filter ini." : "No users match this filter."}
            description={
              isId
                ? "Coba pilih tab Semua atau ubah kata kunci pencarian."
                : "Try switching to All or adjusting your search query."
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <Card key={row.userId} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-ink">{row.fullName}</h2>
                    {row.isSuperAdmin && (
                      <Badge variant="teal">Super Admin</Badge>
                    )}
                    <Badge variant="neutral" className="capitalize">
                      {row.role.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-ink-muted">{row.email}</p>
                </div>
                <span className="text-xs text-ink-subtle">
                  {new Date(row.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {aiFeatures.map((feature) => {
                  const state = row.features[feature];
                  const status: AiAccessStatus = state.status;
                  const noteKey = `${row.userId}:${feature}`;
                  const busy =
                    reviewMutation.isPending &&
                    reviewMutation.variables?.userId === row.userId &&
                    reviewMutation.variables?.feature === feature;

                  return (
                    <div
                      key={feature}
                      className="flex flex-col justify-between gap-3 rounded-2xl bg-surface-warm p-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {isId
                              ? AI_FEATURE_LABELS[feature].id
                              : AI_FEATURE_LABELS[feature].en}
                          </p>
                          <Badge variant={statusBadgeVariant(status)}>
                            {isId
                              ? AI_STATUS_LABELS[status].id
                              : AI_STATUS_LABELS[status].en}
                          </Badge>
                        </div>

                        {state.requestNote && (
                          <p className="rounded-xl bg-surface px-3 py-2 text-xs text-ink-muted">
                            <span className="font-semibold text-ink">
                              {isId ? "Catatan user: " : "Request note: "}
                            </span>
                            {state.requestNote}
                          </p>
                        )}
                        {state.adminNote && (
                          <p className="text-xs text-teal-800">
                            <span className="font-semibold">
                              {isId ? "Catatan admin: " : "Admin note: "}
                            </span>
                            {state.adminNote}
                          </p>
                        )}
                      </div>

                      {row.isSuperAdmin ? (
                        <p className="text-xs font-medium text-teal-700">
                          {isId
                            ? "Selalu aktif untuk Super Admin."
                            : "Always enabled for Super Admin."}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={adminNotes[noteKey] ?? ""}
                            onChange={(e) =>
                              setAdminNotes((prev) => ({ ...prev, [noteKey]: e.target.value }))
                            }
                            placeholder={
                              isId ? "Catatan admin (opsional)" : "Admin note (optional)"
                            }
                            className="w-full rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-ink"
                          />
                          <div className="flex flex-wrap gap-2">
                            {status !== "approved" && (
                              <Button
                                size="sm"
                                loading={busy && reviewMutation.variables?.status === "approved"}
                                disabled={busy}
                                onClick={() =>
                                  reviewMutation.mutate({
                                    userId: row.userId,
                                    feature,
                                    status: "approved",
                                    adminNote: adminNotes[noteKey]?.trim() || undefined,
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                {isId ? "Setujui" : "Approve"}
                              </Button>
                            )}
                            {status === "pending" && (
                              <Button
                                size="sm"
                                variant="danger"
                                loading={busy && reviewMutation.variables?.status === "rejected"}
                                disabled={busy}
                                onClick={() =>
                                  reviewMutation.mutate({
                                    userId: row.userId,
                                    feature,
                                    status: "rejected",
                                    adminNote: adminNotes[noteKey]?.trim() || undefined,
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                {isId ? "Tolak" : "Reject"}
                              </Button>
                            )}
                            {status === "approved" && (
                              <Button
                                size="sm"
                                variant="danger"
                                loading={busy && reviewMutation.variables?.status === "revoked"}
                                disabled={busy}
                                onClick={() =>
                                  reviewMutation.mutate({
                                    userId: row.userId,
                                    feature,
                                    status: "revoked",
                                    adminNote: adminNotes[noteKey]?.trim() || undefined,
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                {isId ? "Cabut Akses" : "Revoke"}
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
