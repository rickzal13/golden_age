import {
  type AefiInput,
  type AefiRecord,
  type AefiSeverity,
  type AefiSymptom,
  type VaccinationInput,
  type VaccinationOverview,
  calculateNationalStatus,
  doseState,
  dueDate,
  vaccinationProgress,
} from "@golden-age/shared";
import { and, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { vaccinationAefiRecords, vaccinationRecords, vaccineSchedules } from "../../lib/db/schema";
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
    .select({
      record: vaccinationRecords,
      schedule: vaccineSchedules,
      aefi: vaccinationAefiRecords,
    })
    .from(vaccinationRecords)
    .innerJoin(vaccineSchedules, eq(vaccineSchedules.id, vaccinationRecords.vaccineScheduleId))
    .leftJoin(
      vaccinationAefiRecords,
      eq(vaccinationAefiRecords.vaccinationRecordId, vaccinationRecords.id),
    )
    .where(eq(vaccinationRecords.childId, childId));

  const doses = rows
    .map(({ record: r, schedule: s, aefi: a }) => {
      const due = dueDate(child.dateOfBirth, s.ageMonths);
      const aefiRecord: AefiRecord | null = a
        ? {
            id: a.id,
            vaccinationRecordId: a.vaccinationRecordId,
            symptoms: a.symptoms as AefiSymptom[],
            temperatureCelsius: a.temperatureCelsius ? Number(a.temperatureCelsius) : null,
            severity: a.severity as AefiSeverity,
            onsetHours: a.onsetHours,
            careGiven: a.careGiven,
            notes: a.notes,
            reportedAt: a.reportedAt.toISOString(),
          }
        : null;

      return {
        id: r.id,
        vaccineName: s.vaccineName,
        doseNumber: s.doseNumber,
        ageMonths: s.ageMonths,
        dueDate: due,
        administeredDate: r.administeredDate,
        location: r.location,
        notes: r.notes,
        aefi: aefiRecord,
        ...doseState(r.administeredDate, due, today),
      };
    })
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.vaccineName.localeCompare(b.vaccineName) ||
        a.doseNumber - b.doseNumber,
    );

  return {
    available: child.countryCode === "ID",
    doses,
    summary: vaccinationProgress(doses),
    nationalStatus: calculateNationalStatus(doses),
  };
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
  ) {
    throw new ValidationError("Tanggal pemberian harus antara tanggal lahir dan hari ini");
  }

  const [record] = await getDb()
    .update(vaccinationRecords)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(vaccinationRecords.id, recordId), eq(vaccinationRecords.childId, childId)))
    .returning();

  if (!record) throw new NotFoundError("Vaccination record not found");
  return record;
}

export async function saveAefiRecord(
  childId: string,
  recordId: string,
  parentId: string,
  input: AefiInput,
) {
  await getChild(childId, parentId);

  const [record] = await getDb()
    .select()
    .from(vaccinationRecords)
    .where(and(eq(vaccinationRecords.id, recordId), eq(vaccinationRecords.childId, childId)));

  if (!record) throw new NotFoundError("Vaccination record not found");
  if (!record.administeredDate) {
    throw new ValidationError("KIPI hanya dapat dicatat untuk vaksin yang sudah diberikan");
  }

  const [aefi] = await getDb()
    .insert(vaccinationAefiRecords)
    .values({
      vaccinationRecordId: recordId,
      symptoms: input.symptoms,
      temperatureCelsius: input.temperatureCelsius ? String(input.temperatureCelsius) : null,
      severity: input.severity,
      onsetHours: input.onsetHours,
      careGiven: input.careGiven,
      notes: input.notes,
      reportedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: vaccinationAefiRecords.vaccinationRecordId,
      set: {
        symptoms: input.symptoms,
        temperatureCelsius: input.temperatureCelsius ? String(input.temperatureCelsius) : null,
        severity: input.severity,
        onsetHours: input.onsetHours,
        careGiven: input.careGiven,
        notes: input.notes,
        reportedAt: new Date(),
      },
    })
    .returning();

  return aefi;
}

export async function deleteAefiRecord(childId: string, recordId: string, parentId: string) {
  await getChild(childId, parentId);

  const [record] = await getDb()
    .select()
    .from(vaccinationRecords)
    .where(and(eq(vaccinationRecords.id, recordId), eq(vaccinationRecords.childId, childId)));

  if (!record) throw new NotFoundError("Vaccination record not found");

  await getDb()
    .delete(vaccinationAefiRecords)
    .where(eq(vaccinationAefiRecords.vaccinationRecordId, recordId));
}
