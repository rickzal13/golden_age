import { z } from "zod";

export function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

export const vaccinationInput = z
  .object({
    administeredDate: z.string().refine(validDate, "Invalid calendar date").nullable(),
    location: z.string().max(255).nullable().optional(),
    notes: z.string().max(1000).nullable().optional(),
  })
  .strict();

export type VaccinationInput = z.infer<typeof vaccinationInput>;

export const aefiSymptoms = [
  "fever",
  "swelling_redness",
  "excessive_crying",
  "vomiting_diarrhea",
  "skin_rash",
  "drowsiness",
  "other",
] as const;

export type AefiSymptom = (typeof aefiSymptoms)[number];

export const aefiSeverity = ["mild", "moderate", "severe"] as const;
export type AefiSeverity = (typeof aefiSeverity)[number];

export const aefiInput = z
  .object({
    symptoms: z.array(z.enum(aefiSymptoms)).min(1, "Pilih minimal satu gejala"),
    temperatureCelsius: z.number().min(35).max(43).nullable().optional(),
    severity: z.enum(aefiSeverity).default("mild"),
    onsetHours: z.number().int().min(0).max(720).nullable().optional(),
    careGiven: z.string().max(1000).nullable().optional(),
    notes: z.string().max(1000).nullable().optional(),
  })
  .strict();

export type AefiInput = z.infer<typeof aefiInput>;

export interface AefiRecord {
  id: string;
  vaccinationRecordId: string;
  symptoms: AefiSymptom[];
  temperatureCelsius: number | null;
  severity: AefiSeverity;
  onsetHours: number | null;
  careGiven: string | null;
  notes: string | null;
  reportedAt: string;
}

export interface VaccinationDose {
  id: string;
  vaccineName: string;
  doseNumber: number;
  ageMonths: number;
  dueDate: string;
  administeredDate: string | null;
  location: string | null;
  notes: string | null;
  status: "pending" | "completed";
  overdue: boolean;
  aefi?: AefiRecord | null;
}

export interface NationalVaccinationStatus {
  idlCompleted: boolean;
  idlCompletedCount: number;
  idlTotalCount: number;
  idlMissingDoses: string[];
  iblCompleted: boolean;
  iblCompletedCount: number;
  iblTotalCount: number;
  iblMissingDoses: string[];
}

export interface VaccinationOverview {
  available: boolean;
  doses: VaccinationDose[];
  summary: { completed: number; total: number; progressPercent: number };
  nationalStatus: NationalVaccinationStatus;
}

export function dueDate(birth: string, months: number): string {
  const d = new Date(`${birth}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

export function doseState(administeredDate: string | null, due: string, today: string) {
  return {
    status: administeredDate ? ("completed" as const) : ("pending" as const),
    overdue: !administeredDate && due < today,
  };
}

export function vaccinationProgress(doses: { administeredDate: string | null }[]) {
  const completed = doses.filter((d) => d.administeredDate).length;
  return {
    completed,
    total: doses.length,
    progressPercent: doses.length ? Math.round((completed / doses.length) * 100) : 0,
  };
}

// Indonesian National Criteria (Kemenkes RI KMK No. 1098/2024)
export const IDL_TARGETS: { name: string; dose: number }[] = [
  { name: "Hepatitis B-0", dose: 1 },
  { name: "BCG", dose: 1 },
  { name: "b-OPV", dose: 1 },
  { name: "b-OPV", dose: 2 },
  { name: "b-OPV", dose: 3 },
  { name: "b-OPV", dose: 4 },
  { name: "DPT-HB-Hib", dose: 1 },
  { name: "DPT-HB-Hib", dose: 2 },
  { name: "DPT-HB-Hib", dose: 3 },
  { name: "PCV", dose: 1 },
  { name: "PCV", dose: 2 },
  { name: "RV", dose: 1 },
  { name: "RV", dose: 2 },
  { name: "RV", dose: 3 },
  { name: "IPV", dose: 1 },
  { name: "Campak Rubela (MR)", dose: 1 },
];

export const IBL_BOOSTER_TARGETS: { name: string; dose: number }[] = [
  { name: "DPT-HB-Hib", dose: 4 },
  { name: "PCV", dose: 3 },
  { name: "IPV", dose: 2 },
  { name: "Campak Rubela (MR)", dose: 2 },
];

export function calculateNationalStatus(
  doses: { vaccineName: string; doseNumber: number; administeredDate: string | null }[],
): NationalVaccinationStatus {
  const completedSet = new Set(
    doses
      .filter((d) => Boolean(d.administeredDate))
      .map((d) => `${d.vaccineName}:${d.doseNumber}`),
  );

  const idlMissing: string[] = [];
  for (const t of IDL_TARGETS) {
    const key = `${t.name}:${t.dose}`;
    if (!completedSet.has(key)) {
      idlMissing.push(`${t.name} (dosis ${t.dose})`);
    }
  }

  const iblBoosterMissing: string[] = [];
  for (const t of IBL_BOOSTER_TARGETS) {
    const key = `${t.name}:${t.dose}`;
    if (!completedSet.has(key)) {
      iblBoosterMissing.push(`${t.name} (dosis ${t.dose})`);
    }
  }

  const idlTotalCount = IDL_TARGETS.length;
  const idlCompletedCount = idlTotalCount - idlMissing.length;
  const idlCompleted = idlMissing.length === 0;

  const iblTotalCount = IDL_TARGETS.length + IBL_BOOSTER_TARGETS.length;
  const iblMissingDoses = [...idlMissing, ...iblBoosterMissing];
  const iblCompletedCount = iblTotalCount - iblMissingDoses.length;
  const iblCompleted = iblMissingDoses.length === 0;

  return {
    idlCompleted,
    idlCompletedCount,
    idlTotalCount,
    idlMissingDoses: idlMissing,
    iblCompleted,
    iblCompletedCount,
    iblTotalCount,
    iblMissingDoses,
  };
}
