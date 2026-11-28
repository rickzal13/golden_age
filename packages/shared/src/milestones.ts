import { z } from "zod";

export const milestoneDomains = [
  "gross_motor",
  "fine_motor",
  "language",
  "social_emotional",
] as const;

export type MilestoneDomain = (typeof milestoneDomains)[number];

export const DOMAIN_LABELS: Record<MilestoneDomain, string> = {
  gross_motor: "Motorik Kasar",
  fine_motor: "Motorik Halus",
  language: "Bahasa & Komunikasi",
  social_emotional: "Sosial & Kemandirian",
};

export const ageRangeKeys = [
  "0-3",
  "3-6",
  "6-9",
  "9-12",
  "12-18",
  "18-24",
  "24-36",
  "36-48",
  "48-60",
] as const;

export type AgeRangeKey = (typeof ageRangeKeys)[number];

export interface AgeRangeMetadata {
  key: AgeRangeKey;
  label: string;
  minMonths: number;
  maxMonths: number;
}

export const AGE_RANGE_DETAILS: Record<AgeRangeKey, AgeRangeMetadata> = {
  "0-3": { key: "0-3", label: "0–3 Bulan", minMonths: 0, maxMonths: 3 },
  "3-6": { key: "3-6", label: "3–6 Bulan", minMonths: 3, maxMonths: 6 },
  "6-9": { key: "6-9", label: "6–9 Bulan", minMonths: 6, maxMonths: 9 },
  "9-12": { key: "9-12", label: "9–12 Bulan", minMonths: 9, maxMonths: 12 },
  "12-18": { key: "12-18", label: "12–18 Bulan", minMonths: 12, maxMonths: 18 },
  "18-24": { key: "18-24", label: "18–24 Bulan", minMonths: 18, maxMonths: 24 },
  "24-36": { key: "24-36", label: "2–3 Tahun", minMonths: 24, maxMonths: 36 },
  "36-48": { key: "36-48", label: "3–4 Tahun", minMonths: 36, maxMonths: 48 },
  "48-60": { key: "48-60", label: "4–5 Tahun", minMonths: 48, maxMonths: 60 },
};

export function getAgeRangeForMonths(ageMonths: number): AgeRangeKey {
  if (ageMonths < 3) return "0-3";
  if (ageMonths < 6) return "3-6";
  if (ageMonths < 9) return "6-9";
  if (ageMonths < 12) return "9-12";
  if (ageMonths < 18) return "12-18";
  if (ageMonths < 24) return "18-24";
  if (ageMonths < 36) return "24-36";
  if (ageMonths < 48) return "36-48";
  return "48-60";
}

export interface MilestoneDefinition {
  id: string;
  code: string;
  ageRange: AgeRangeKey;
  ageStartMonths: number;
  ageEndMonths: number;
  domain: MilestoneDomain;
  title: string;
  description: string;
  orderIndex: number;
}

export interface ChildMilestoneItem extends MilestoneDefinition {
  achieved: boolean;
  achievedDate: string | null;
  notes: string | null;
}

export interface DomainProgress {
  domain: MilestoneDomain;
  label: string;
  achieved: number;
  total: number;
  percentage: number;
}

export interface AgeGroupMilestones {
  ageRange: AgeRangeKey;
  label: string;
  minMonths: number;
  maxMonths: number;
  isCurrentAge: boolean;
  totalCount: number;
  achievedCount: number;
  percentage: number;
  milestones: ChildMilestoneItem[];
}

export interface MilestonesOverview {
  childAgeMonths: number;
  currentAgeRange: AgeRangeKey;
  summary: {
    totalMilestones: number;
    totalAchieved: number;
    overallPercentage: number;
    byDomain: Record<MilestoneDomain, DomainProgress>;
  };
  ageGroups: AgeGroupMilestones[];
}

export const updateMilestoneInput = z
  .object({
    achieved: z.boolean(),
    achievedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid calendar date (YYYY-MM-DD)")
      .nullable()
      .optional(),
    notes: z.string().max(500).nullable().optional(),
  })
  .strict();

export type UpdateMilestoneInput = z.infer<typeof updateMilestoneInput>;
