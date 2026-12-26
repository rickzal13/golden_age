import { z } from "zod";

export const aiFeatures = ["play_ai", "telegram_ai"] as const;
export type AiFeature = (typeof aiFeatures)[number];

export const aiAccessStatuses = ["none", "pending", "approved", "rejected", "revoked"] as const;
export type AiAccessStatus = (typeof aiAccessStatuses)[number];

export const adminReviewStatuses = ["approved", "rejected", "revoked"] as const;
export type AdminReviewStatus = (typeof adminReviewStatuses)[number];

export const AI_FEATURE_LABELS: Record<
  AiFeature,
  { id: string; en: string; descId: string; descEn: string }
> = {
  play_ai: {
    id: "Play & Bank Soal AI",
    en: "Play & Content Bank AI",
    descId: "Generator ide bermain, draft soal tebak suara AI, dan cerita 5 halaman AI.",
    descEn: "AI play idea generator, sound quiz item drafts, and 5-page AI story drafts.",
  },
  telegram_ai: {
    id: "Asisten AI Telegram",
    en: "Telegram AI Assistant",
    descId: "Chat bebas tanya jawab AI lewat Telegram. Perintah slash (/weight, /status, /play) tetap aktif tanpa approval.",
    descEn: "Free-text AI chat on Telegram. Slash commands (/weight, /status, /play) keep working without approval.",
  },
};

export const AI_STATUS_LABELS: Record<AiAccessStatus, { id: string; en: string }> = {
  none: { id: "Belum Diminta", en: "Not Requested" },
  pending: { id: "Menunggu Approval", en: "Pending Approval" },
  approved: { id: "Disetujui", en: "Approved" },
  rejected: { id: "Ditolak", en: "Rejected" },
  revoked: { id: "Dicabut", en: "Revoked" },
};

export const requestAiAccessInput = z
  .object({
    feature: z.enum(aiFeatures),
    requestNote: z.string().trim().max(300).optional(),
  })
  .strict();

export type RequestAiAccessInput = z.infer<typeof requestAiAccessInput>;

export const updateAiAccessInput = z
  .object({
    status: z.enum(adminReviewStatuses),
    adminNote: z.string().trim().max(300).optional(),
  })
  .strict();

export type UpdateAiAccessInput = z.infer<typeof updateAiAccessInput>;

export interface UserAiFeatureState {
  feature: AiFeature;
  status: AiAccessStatus;
  allowed: boolean;
  requestNote: string | null;
  adminNote: string | null;
  requestedAt: string | null;
  reviewedAt: string | null;
}

export interface MyAiAccessResponse {
  isSuperAdmin: boolean;
  features: Record<AiFeature, UserAiFeatureState>;
}

export interface AdminAiAccessUserRow {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  isSuperAdmin: boolean;
  createdAt: string;
  features: Record<AiFeature, UserAiFeatureState>;
}

export function normalizeSuperAdminEmails(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}
