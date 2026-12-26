import type { FamilyMemberItem, FamilyOverview } from "@golden-age/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { Input } from "../../../components/ui/Input";
import {
  getFamilyOverviewApi,
  inviteFamilyMemberApi,
  leaveFamilyApi,
  removeFamilyMemberApi,
} from "../api";

export function FamilySection() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const client = useQueryClient();

  const [email, setEmail] = useState("");
  const [relationLabel, setRelationLabel] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [removeTarget, setRemoveTarget] = useState<FamilyMemberItem | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const familyQuery = useQuery({
    queryKey: ["family"],
    queryFn: getFamilyOverviewApi,
  });

  const invalidateRelated = async (res: { data: FamilyOverview }) => {
    client.setQueryData(["family"], res);
    await Promise.all([
      client.invalidateQueries({ queryKey: ["children"] }),
      client.invalidateQueries({ queryKey: ["play-bank"] }),
    ]);
  };

  const inviteMutation = useMutation({
    mutationFn: () =>
      inviteFamilyMemberApi({
        email: email.trim(),
        relationLabel: relationLabel.trim() || undefined,
      }),
    onSuccess: async (res) => {
      await invalidateRelated(res);
      setEmail("");
      setRelationLabel("");
      setErrorMsg("");
      setFeedback(
        isId
          ? "Anggota keluarga ditambahkan. Begitu email tersebut login, data anak otomatis tersinkron."
          : "Family member added. Once that email signs in, shared child records sync automatically.",
      );
    },
    onError: async (err: unknown) => {
      setFeedback("");
      let msg = isId ? "Gagal menambahkan anggota keluarga." : "Failed to add family member.";
      const maybeResp = (err as { response?: Response }).response;
      if (maybeResp) {
        try {
          const body = (await maybeResp.json()) as { error?: { message?: string } };
          if (body?.error?.message) msg = body.error.message;
        } catch {
          // ignore
        }
      }
      setErrorMsg(msg);
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeFamilyMemberApi,
    onSuccess: async (res) => {
      await invalidateRelated(res);
      setRemoveTarget(null);
      setErrorMsg("");
      setFeedback(isId ? "Anggota keluarga dihapus." : "Family member removed.");
    },
    onError: () => {
      setRemoveTarget(null);
      setErrorMsg(isId ? "Gagal menghapus anggota keluarga." : "Failed to remove member.");
    },
  });

  const leaveMutation = useMutation({
    mutationFn: leaveFamilyApi,
    onSuccess: async (res) => {
      await invalidateRelated(res);
      setConfirmLeave(false);
      setErrorMsg("");
      setFeedback(isId ? "Anda telah keluar dari keluarga bersama." : "You left the shared family.");
    },
    onError: () => {
      setConfirmLeave(false);
      setErrorMsg(isId ? "Gagal keluar dari keluarga." : "Failed to leave family.");
    },
  });

  const data = familyQuery.data?.data;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-teal-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-ink">
            {isId ? "Anggota Keluarga" : "Family Sharing"}
          </h2>
        </div>
        {data && (
          <Badge variant={data.role === "owner" ? "teal" : "neutral"}>
            {data.role === "owner"
              ? isId
                ? "Pemilik Utama"
                : "Primary Owner"
              : isId
                ? "Anggota (Editor)"
                : "Member (Editor)"}
          </Badge>
        )}
      </div>

      <p className="text-xs text-ink-muted">
        {isId
          ? "Tambahkan email anggota keluarga (mis. pasangan atau kakek/nenek) agar saat login mereka bisa melihat serta menginput/memperbarui data anak & bank soal yang sama. Izin fitur AI tetap mengikuti approval email masing-masing."
          : "Add family members by email so they can view and edit the same children and content bank once signed in. AI access approvals stay per email."}
      </p>

      {feedback && (
        <output className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </output>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}

      {data?.role === "member" ? (
        <div className="space-y-3 rounded-xl bg-surface-warm p-4 text-sm">
          <div>
            <p className="font-semibold text-ink">
              {isId ? "Terhubung ke keluarga " : "Connected to "}
              {data.owner.fullName}
            </p>
            <p className="text-xs text-ink-muted">{data.owner.email}</p>
            {data.myRelationLabel && (
              <p className="mt-1 text-xs text-teal-700">
                {isId ? "Label: " : "Label: "}
                {data.myRelationLabel}
              </p>
            )}
          </div>
          <p className="text-xs text-ink-subtle">
            {isId
              ? "Anda memiliki akses Editor untuk semua anak & bank soal. Hanya Pemilik Utama yang dapat mengarsipkan anak atau mengelola anggota."
              : "You have Editor access to all children and content bank items. Only the Primary Owner can archive children or manage members."}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmLeave(true)}
            loading={leaveMutation.isPending}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? "Keluar dari Keluarga" : "Leave Family"}
          </Button>
        </div>
      ) : (
        <>
          <form
            className="grid gap-3 rounded-xl bg-surface-warm p-4 sm:grid-cols-12 sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (!email.trim()) return;
              inviteMutation.mutate();
            }}
          >
            <div className="sm:col-span-6">
              <Input
                id="fam-email"
                label={isId ? "Email Anggota Keluarga" : "Family Member Email"}
                type="email"
                required
                placeholder="ayah@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                id="fam-label"
                label={isId ? "Hubungan (opsional)" : "Relation (optional)"}
                type="text"
                placeholder={isId ? "Ibu / Ayah / Nenek" : "Mom / Dad / Grandma"}
                value={relationLabel}
                onChange={(e) => setRelationLabel(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Button
                type="submit"
                className="w-full"
                loading={inviteMutation.isPending}
                disabled={!email.trim()}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {isId ? "Undang" : "Invite"}
              </Button>
            </div>
          </form>

          {data && data.members.length === 0 ? (
            <p className="text-xs text-ink-subtle">
              {isId
                ? "Belum ada anggota keluarga yang ditambahkan."
                : "No family members added yet."}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {data?.members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold text-ink">
                        {m.memberFullName || m.memberEmail}
                      </span>
                      <Badge variant={m.status === "active" ? "success" : "warning"}>
                        {m.status === "active"
                          ? isId
                            ? "Aktif"
                            : "Active"
                          : isId
                            ? "Menunggu Login"
                            : "Pending Login"}
                      </Badge>
                      {m.relationLabel && <Badge variant="neutral">{m.relationLabel}</Badge>}
                    </div>
                    {m.memberFullName && (
                      <p className="truncate text-xs text-ink-muted">{m.memberEmail}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(m)}
                    aria-label={isId ? "Hapus anggota" : "Remove member"}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmationDialog
        open={!!removeTarget}
        title={isId ? "Hapus anggota keluarga?" : "Remove family member?"}
        description={
          isId
            ? `${removeTarget?.memberEmail ?? ""} tidak akan lagi dapat mengakses data anak keluarga Anda.`
            : `${removeTarget?.memberEmail ?? ""} will no longer have access to your family's child records.`
        }
        confirmLabel={isId ? "Hapus" : "Remove"}
        variant="danger"
        loading={removeMutation.isPending}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) removeMutation.mutate(removeTarget.id);
        }}
      />

      <ConfirmationDialog
        open={confirmLeave}
        title={isId ? "Keluar dari keluarga bersama?" : "Leave shared family?"}
        description={
          isId
            ? "Anda tidak akan lagi melihat data anak dari keluarga ini sampai diundang kembali."
            : "You will no longer see this family's children until invited again."
        }
        confirmLabel={isId ? "Keluar" : "Leave"}
        variant="danger"
        loading={leaveMutation.isPending}
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => leaveMutation.mutate()}
      />
    </Card>
  );
}
