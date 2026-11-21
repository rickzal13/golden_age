import {
  type VaccinationInput,
  type VaccinationOverview,
  doseState,
  dueDate,
  vaccinationProgress,
} from "@golden-age/shared";
import { and, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { vaccinationRecords, vaccineSchedules } from "../../lib/db/schema";
import { NotFoundError, ValidationError } from "../../lib/errors";
import { getChild } from "../children/children.service";
export const scheduleVersion = "ID-KMK1098-2024-v1";
export async function generateVaccinations(
  db: Pick<ReturnType<typeof getDb>, "select" | "insert">,
  child: { id: string; countryCode: string; parentId: string },
) {
  if (child.countryCode !== "ID") return;
  const schedules = await db
    .select()
    .from(vaccineSchedules)
    .where(eq(vaccineSchedules.version, scheduleVersion));
  if (!schedules.length) throw new Error("Vaccination schedule not seeded");
  await db
    .insert(vaccinationRecords)
    .values(
      schedules.map((s) => ({
        childId: child.id,
        vaccineScheduleId: s.id,
        createdBy: child.parentId,
      })),
    )
    .onConflictDoNothing();
}
export async function listVaccinations(
  childId: string,
  parentId: string,
): Promise<VaccinationOverview> {
  const child = await getChild(childId, parentId);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const rows = await getDb()
    .select({ record: vaccinationRecords, schedule: vaccineSchedules })
    .from(vaccinationRecords)
    .innerJoin(vaccineSchedules, eq(vaccineSchedules.id, vaccinationRecords.vaccineScheduleId))
    .where(eq(vaccinationRecords.childId, childId));
  const doses = rows
    .map(({ record: r, schedule: s }) => {
      const due = dueDate(child.dateOfBirth, s.ageMonths);
      return {
        id: r.id,
        vaccineName: s.vaccineName,
        doseNumber: s.doseNumber,
        ageMonths: s.ageMonths,
        dueDate: due,
        administeredDate: r.administeredDate,
        location: r.location,
        notes: r.notes,
        ...doseState(r.administeredDate, due, today),
      };
    })
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.vaccineName.localeCompare(b.vaccineName) ||
        a.doseNumber - b.doseNumber,
    );
  return { available: child.countryCode === "ID", doses, summary: vaccinationProgress(doses) };
}
export async function updateVaccination(
  childId: string,
  recordId: string,
  parentId: string,
  input: VaccinationInput,
) {
  const child = await getChild(childId, parentId);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (
    input.administeredDate &&
    (input.administeredDate < child.dateOfBirth || input.administeredDate > today)
  )
    throw new ValidationError("Tanggal pemberian harus antara tanggal lahir dan hari ini");
  const [record] = await getDb()
    .update(vaccinationRecords)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(vaccinationRecords.id, recordId), eq(vaccinationRecords.childId, childId)))
    .returning();
  if (!record) throw new NotFoundError("Vaccination record not found");
  return record;
}
