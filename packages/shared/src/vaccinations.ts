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
}
export interface VaccinationOverview {
  available: boolean;
  doses: VaccinationDose[];
  summary: { completed: number; total: number; progressPercent: number };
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
