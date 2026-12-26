import {
  AI_FEATURE_LABELS,
  AI_STATUS_LABELS,
  type AiFeature,
} from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { getMyAiAccessApi, requestAiAccessApi } from "../api";

export function statusBadgeVariant(status: string): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "approved":
      return "success";
    case "pending":
      return "warning";
    case "rejected":
    case "revoked":
      return "danger";
    default:
      return "neutral";
  }
}

export function AiAccessGate({
  feature,
  children,
  compact = false,
}: {
  feature: AiFeature;
  children: ReactNode;
  compact?: boolean;
}) {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const accessQuery = useQuery({
    queryKey: ["ai-access-me"],
    queryFn: getMyAiAccessApi,
  });

  const requestMutation = useMutation({
    mutationFn: () =>
      requestAiAccessApi({
        feature,
        requestNote: note.trim() || undefined,
      }),
    onSuccess: (res) => {
      client.setQueryData(["ai-access-me"], res);
      setNote("");
      setErrorMsg("");
      setFeedback(
        isId
          ? "Permintaan dikirim! Menunggu approval Super Admin."
          : "Request sent! Waiting for Super Admin approval.",
      );
    },
    onError: () => {
      setErrorMsg(
        isId
          ? "Gagal mengirim permintaan akses AI."
          : "Failed to send AI access request.",
      );
    },
  });

  const state = accessQuery.data?.data?.features?.[feature];
  if (state?.allowed) {
    return <>{children}</>;
  }

  const label = AI_FEATURE_LABELS[feature];
  const status = state?.status ?? "none";
  const statusLabel = isId ? AI_STATUS_LABELS[status].id : AI_STATUS_LABELS[status].en;

  if (accessQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-line bg-surface-warm p-4 text-xs text-ink-muted">
        {isId ? "Memeriksa akses AI…" : "Checking AI access…"}
      </div>
    );
  }

  return (
    <div
      className={`space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/50 ${compact ? "p-3" : "p-4"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            {status === "pending" ? (
              <Clock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-ink">
              {isId ? label.id : label.en}
            </p>
            <p className="text-xs leading-relaxed text-ink-muted">
              {status === "pending"
                ? isId
                  ? "Permintaan Anda sedang menunggu persetujuan Super Admin."
                  : "Your request is waiting for Super Admin approval."
                : status === "rejected" || status === "revoked"
                  ? isId
                    ? "Akses AI saat ini tidak aktif. Anda dapat mengajukan ulang."
                    : "AI access is currently inactive. You can request access again."
                  : isId
                    ? "Fitur ini membutuhkan persetujuan Super Admin sebelum bisa digunakan."
                    : "This AI feature requires Super Admin approval before use."}
            </p>
            {state?.adminNote && (
              <p className="text-xs font-medium text-amber-800">
                {isId ? "Catatan admin: " : "Admin note: "}
                {state.adminNote}
              </p>
            )}
          </div>
        </div>
        <Badge variant={statusBadgeVariant(status)}>{statusLabel}</Badge>
      </div>

      {status !== "pending" && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isId ? "Catatan singkat untuk admin (opsional)" : "Short note for admin (optional)"
            }
            className="flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
          />
          <Button
            size="sm"
            variant="secondary"
            loading={requestMutation.isPending}
            onClick={() => requestMutation.mutate()}
          >
            {isId ? "Minta Akses AI" : "Request AI Access"}
          </Button>
        </div>
      )}

      {feedback && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
