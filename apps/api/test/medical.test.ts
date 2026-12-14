import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";
import { createDb } from "../src/lib/db";
import { children, users } from "../src/lib/db/schema";
import { createChild } from "../src/modules/children/children.service";
import {
  createMedicalRecord,
  deleteMedicalRecord,
  getMedicalHistoryOverview,
  updateMedicalRecord,
} from "../src/modules/medical/medical.service";

const env = loadEnv();
const db = createDb(env);
const parentId = crypto.randomUUID();
let childId = "";
let createdId = "";

beforeAll(async () => {
  await db.insert(users).values({
    id: parentId,
    email: `medical-${parentId}@test.local`,
    fullName: "Medical test parent",
  });
  const child = await createChild(parentId, {
    name: "Medical baby",
    gender: "male",
    dateOfBirth: "2025-10-01",
  });
  childId = child.id;
});

afterAll(async () => {
  await db.delete(children).where(eq(children.parentId, parentId));
  await db.delete(users).where(eq(users.id, parentId));
});

describe("Phase 9 - Medical History Backend Integration", () => {
  it("requires authentication on medical endpoints", async () => {
    const res = await createApp(env).request(`/api/v1/children/${childId}/medical`);
    expect(res.status).toBe(401);
  });

  it("creates, filters, updates, and deletes medical records including allergies", async () => {
    const created = await createMedicalRecord(childId, parentId, {
      recordType: "allergy",
      title: "Alergi Telur Ayam",
      recordDate: "2026-11-01",
      severity: "moderate",
      allergyStatus: "active",
      symptoms: "Ruam merah di wajah",
      treatment: "Cetirizine syrup sesuai anjuran dokter",
      doctorName: "dr. Budi, Sp.A",
      facilityName: "Klinik Tumbuh Kembang",
      followUpDate: "2027-01-15",
    });

    expect(created.records.length).toBe(1);
    expect(created.activeAllergies.length).toBe(1);
    expect(created.summary.activeAllergiesCount).toBe(1);
    expect(created.summary.upcomingFollowUp?.title).toBe("Alergi Telur Ayam");
    createdId = created.records[0]?.id ?? "";
    expect(createdId).not.toBe("");

    const filteredIllness = await getMedicalHistoryOverview(childId, parentId, "illness");
    expect(filteredIllness.records.length).toBe(0);
    expect(filteredIllness.activeAllergies.length).toBe(1);

    const updated = await updateMedicalRecord(childId, createdId, parentId, {
      allergyStatus: "resolved",
      endDate: "2026-12-10",
    });
    expect(updated.activeAllergies.length).toBe(0);
    expect(updated.records[0]?.endDate).toBe("2026-12-10");

    const afterDelete = await deleteMedicalRecord(childId, createdId, parentId);
    expect(afterDelete.records.length).toBe(0);
  });

  it("rejects out-of-range dates and unauthorized parent access", async () => {
    await expect(
      createMedicalRecord(childId, parentId, {
        recordType: "illness",
        title: "Demam",
        recordDate: "2025-01-01",
        severity: "mild",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const strangerId = crypto.randomUUID();
    await expect(getMedicalHistoryOverview(childId, strangerId)).rejects.toMatchObject({
      message: "Access denied",
    });
  });
});
