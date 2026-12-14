import {
  type AllergyStatus,
  type CreateMedicalRecordInput,
  type MedicalHistoryOverview,
  type MedicalRecordItem,
  type MedicalRecordType,
  type MedicalSeverity,
  type UpdateMedicalRecordInput,
  calculateAgeMonths,
  getActiveAllergies,
  medicalRecordTypes,
  summarizeMedicalHistory,
} from "@golden-age/shared";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { medicalRecords } from "../../lib/db/schema";
import { NotFoundError, ValidationError } from "../../lib/errors";
import { getChild } from "../children/children.service";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function mapMedicalRow(row: typeof medicalRecords.$inferSelect): MedicalRecordItem {
  return {
    id: row.id,
    recordType: row.recordType as MedicalRecordType,
    title: row.title,
    recordDate: row.recordDate,
    endDate: row.endDate ?? null,
    severity: row.severity as MedicalSeverity,
    allergyStatus: (row.allergyStatus as AllergyStatus | null) ?? null,
    symptoms: row.symptoms ?? null,
    diagnosis: row.diagnosis ?? null,
    treatment: row.treatment ?? null,
    doctorName: row.doctorName ?? null,
    facilityName: row.facilityName ?? null,
    followUpDate: row.followUpDate ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function validateRecordDates(
  dateOfBirth: string,
  recordDate: string,
  endDate: string | null | undefined,
  followUpDate: string | null | undefined,
) {
  const today = todayJakarta();
  if (recordDate < dateOfBirth || recordDate > today) {
    throw new ValidationError("Tanggal kejadian harus antara tanggal lahir anak dan hari ini");
  }
  if (endDate && endDate < recordDate) {
    throw new ValidationError("Tanggal selesai harus sama atau setelah tanggal kejadian");
  }
  if (followUpDate && followUpDate < dateOfBirth) {
    throw new ValidationError("Tanggal kontrol ulang tidak valid");
  }
}

export async function getMedicalHistoryOverview(
  childId: string,
  parentId: string,
  typeFilter?: string,
): Promise<MedicalHistoryOverview> {
  if (typeFilter && !(medicalRecordTypes as readonly string[]).includes(typeFilter)) {
    throw new ValidationError("Kategori catatan medis tidak valid");
  }

  const child = await getChild(childId, parentId);
  const rows = await getDb()
    .select()
    .from(medicalRecords)
    .where(eq(medicalRecords.childId, childId))
    .orderBy(desc(medicalRecords.recordDate), desc(medicalRecords.createdAt));

  const allItems = rows.map(mapMedicalRow);
  const today = todayJakarta();

  return {
    childAgeMonths: calculateAgeMonths(new Date(child.dateOfBirth)),
    summary: summarizeMedicalHistory(allItems, today),
    activeAllergies: getActiveAllergies(allItems),
    records: typeFilter ? allItems.filter((item) => item.recordType === typeFilter) : allItems,
  };
}

export async function createMedicalRecord(
  childId: string,
  parentId: string,
  input: CreateMedicalRecordInput,
): Promise<MedicalHistoryOverview> {
  const child = await getChild(childId, parentId);
  validateRecordDates(child.dateOfBirth, input.recordDate, input.endDate, input.followUpDate);

  const allergyStatus = input.recordType === "allergy" ? (input.allergyStatus ?? "active") : null;

  await getDb()
    .insert(medicalRecords)
    .values({
      childId,
      recordType: input.recordType,
      title: input.title.trim(),
      recordDate: input.recordDate,
      endDate: input.endDate ?? null,
      severity: input.severity,
      allergyStatus,
      symptoms: input.symptoms ?? null,
      diagnosis: input.diagnosis ?? null,
      treatment: input.treatment ?? null,
      doctorName: input.doctorName ?? null,
      facilityName: input.facilityName ?? null,
      followUpDate: input.followUpDate ?? null,
      notes: input.notes ?? null,
      createdBy: parentId,
    });

  return getMedicalHistoryOverview(childId, parentId);
}

export async function updateMedicalRecord(
  childId: string,
  recordId: string,
  parentId: string,
  input: UpdateMedicalRecordInput,
): Promise<MedicalHistoryOverview> {
  const child = await getChild(childId, parentId);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(medicalRecords)
    .where(and(eq(medicalRecords.id, recordId), eq(medicalRecords.childId, childId)));

  if (!existing) {
    throw new NotFoundError("Medical record not found");
  }

  const nextRecordDate = input.recordDate ?? existing.recordDate;
  const nextEndDate = input.endDate !== undefined ? input.endDate : existing.endDate;
  const nextFollowUpDate =
    input.followUpDate !== undefined ? input.followUpDate : existing.followUpDate;
  validateRecordDates(child.dateOfBirth, nextRecordDate, nextEndDate, nextFollowUpDate);

  const nextType = input.recordType ?? (existing.recordType as MedicalRecordType);
  const nextAllergyStatus =
    nextType === "allergy"
      ? ((input.allergyStatus !== undefined ? input.allergyStatus : existing.allergyStatus) ??
        "active")
      : null;

  await db
    .update(medicalRecords)
    .set({
      ...(input.recordType !== undefined ? { recordType: input.recordType } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.recordDate !== undefined ? { recordDate: input.recordDate } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
      ...(input.severity !== undefined ? { severity: input.severity } : {}),
      allergyStatus: nextAllergyStatus,
      ...(input.symptoms !== undefined ? { symptoms: input.symptoms } : {}),
      ...(input.diagnosis !== undefined ? { diagnosis: input.diagnosis } : {}),
      ...(input.treatment !== undefined ? { treatment: input.treatment } : {}),
      ...(input.doctorName !== undefined ? { doctorName: input.doctorName } : {}),
      ...(input.facilityName !== undefined ? { facilityName: input.facilityName } : {}),
      ...(input.followUpDate !== undefined ? { followUpDate: input.followUpDate } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(medicalRecords.id, recordId), eq(medicalRecords.childId, childId)));

  return getMedicalHistoryOverview(childId, parentId);
}

export async function deleteMedicalRecord(
  childId: string,
  recordId: string,
  parentId: string,
): Promise<MedicalHistoryOverview> {
  await getChild(childId, parentId);

  const [deleted] = await getDb()
    .delete(medicalRecords)
    .where(and(eq(medicalRecords.id, recordId), eq(medicalRecords.childId, childId)))
    .returning();

  if (!deleted) {
    throw new NotFoundError("Medical record not found");
  }

  return getMedicalHistoryOverview(childId, parentId);
}
