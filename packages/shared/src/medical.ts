import { z } from "zod";
import { validDate } from "./vaccinations";

export const medicalRecordTypes = [
  "illness",
  "doctor_visit",
  "medication",
  "allergy",
  "hospitalization",
] as const;
export type MedicalRecordType = (typeof medicalRecordTypes)[number];

export const MEDICAL_TYPE_LABELS: Record<MedicalRecordType, string> = {
  illness: "Sakit / Keluhan",
  doctor_visit: "Kunjungan Dokter",
  medication: "Obat / Resep",
  allergy: "Alergi Medis",
  hospitalization: "Rawat Inap / UGD",
};

export const medicalSeverities = ["mild", "moderate", "severe"] as const;
export type MedicalSeverity = (typeof medicalSeverities)[number];

export const MEDICAL_SEVERITY_LABELS: Record<MedicalSeverity, string> = {
  mild: "Ringan",
  moderate: "Sedang",
  severe: "Berat",
};

export const allergyStatuses = ["active", "resolved"] as const;
export type AllergyStatus = (typeof allergyStatuses)[number];

export const ALLERGY_STATUS_LABELS: Record<AllergyStatus, string> = {
  active: "Aktif",
  resolved: "Sudah Mereda",
};

export interface MedicalRecordItem {
  id: string;
  recordType: MedicalRecordType;
  title: string;
  recordDate: string;
  endDate: string | null;
  severity: MedicalSeverity;
  allergyStatus: AllergyStatus | null;
  symptoms: string | null;
  diagnosis: string | null;
  treatment: string | null;
  doctorName: string | null;
  facilityName: string | null;
  followUpDate: string | null;
  notes: string | null;
  createdAt: string;
}

export interface MedicalHistorySummary {
  totalRecords: number;
  activeAllergiesCount: number;
  visitsCount: number;
  upcomingFollowUp: {
    recordId: string;
    title: string;
    followUpDate: string;
    facilityName: string | null;
  } | null;
}

export interface MedicalHistoryOverview {
  childAgeMonths: number;
  summary: MedicalHistorySummary;
  activeAllergies: MedicalRecordItem[];
  records: MedicalRecordItem[];
}

const optionalDate = z.string().refine(validDate, "Tanggal tidak valid").nullable().optional();

const medicalRecordBaseSchema = z.object({
  recordType: z.enum(medicalRecordTypes),
  title: z.string().trim().min(1, "Judul catatan wajib diisi").max(255),
  recordDate: z.string().refine(validDate, "Tanggal kejadian tidak valid"),
  endDate: optionalDate,
  severity: z.enum(medicalSeverities).default("mild"),
  allergyStatus: z.enum(allergyStatuses).nullable().optional(),
  symptoms: z.string().max(1000).nullable().optional(),
  diagnosis: z.string().max(255).nullable().optional(),
  treatment: z.string().max(1000).nullable().optional(),
  doctorName: z.string().max(255).nullable().optional(),
  facilityName: z.string().max(255).nullable().optional(),
  followUpDate: optionalDate,
  notes: z.string().max(1000).nullable().optional(),
});

export const createMedicalRecordInput = medicalRecordBaseSchema
  .strict()
  .refine((data) => !data.endDate || data.endDate >= data.recordDate, {
    message: "Tanggal selesai harus sama atau setelah tanggal mulai",
    path: ["endDate"],
  });

export type CreateMedicalRecordInput = z.infer<typeof createMedicalRecordInput>;

export const updateMedicalRecordInput = medicalRecordBaseSchema
  .partial()
  .strict()
  .refine((data) => !data.recordDate || !data.endDate || data.endDate >= data.recordDate, {
    message: "Tanggal selesai harus sama atau setelah tanggal mulai",
    path: ["endDate"],
  });

export type UpdateMedicalRecordInput = z.infer<typeof updateMedicalRecordInput>;

/** Mengembalikan daftar catatan alergi medis yang berstatus aktif. */
export function getActiveAllergies(records: MedicalRecordItem[]): MedicalRecordItem[] {
  return records.filter(
    (record) => record.recordType === "allergy" && record.allergyStatus !== "resolved",
  );
}

/** Menghitung ringkasan riwayat medis dan jadwal kontrol ulang terdekat. */
export function summarizeMedicalHistory(
  records: MedicalRecordItem[],
  today: string,
): MedicalHistorySummary {
  const activeAllergiesCount = getActiveAllergies(records).length;
  const visitsCount = records.filter(
    (r) => r.recordType === "doctor_visit" || r.recordType === "hospitalization",
  ).length;

  const upcomingCandidates = records
    .filter((r) => r.followUpDate !== null && r.followUpDate >= today)
    .sort((a, b) => (a.followUpDate ?? "").localeCompare(b.followUpDate ?? ""));

  const next = upcomingCandidates[0];

  return {
    totalRecords: records.length,
    activeAllergiesCount,
    visitsCount,
    upcomingFollowUp: next?.followUpDate
      ? {
          recordId: next.id,
          title: next.title,
          followUpDate: next.followUpDate,
          facilityName: next.facilityName,
        }
      : null,
  };
}
