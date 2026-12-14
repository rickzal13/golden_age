import { describe, expect, it } from "bun:test";
import {
  type MedicalRecordItem,
  createMedicalRecordInput,
  getActiveAllergies,
  summarizeMedicalHistory,
  updateMedicalRecordInput,
} from "../src";

describe("Phase 9 - Shared Medical History Logic", () => {
  it("filters active allergies and computes medical history summary", () => {
    const records: MedicalRecordItem[] = [
      {
        id: "m1",
        recordType: "allergy",
        title: "Alergi Amoksisilin",
        recordDate: "2026-06-01",
        endDate: null,
        severity: "severe",
        allergyStatus: "active",
        symptoms: "Biduran menyeluruh",
        diagnosis: null,
        treatment: "Hindari golongan penisilin",
        doctorName: null,
        facilityName: null,
        followUpDate: null,
        notes: null,
        createdAt: "2026-06-01T00:00:00Z",
      },
      {
        id: "m2",
        recordType: "allergy",
        title: "Ruam Susu Sapi Ringan",
        recordDate: "2026-02-01",
        endDate: "2026-05-01",
        severity: "mild",
        allergyStatus: "resolved",
        symptoms: null,
        diagnosis: null,
        treatment: null,
        doctorName: null,
        facilityName: null,
        followUpDate: null,
        notes: null,
        createdAt: "2026-02-01T00:00:00Z",
      },
      {
        id: "m3",
        recordType: "doctor_visit",
        title: "Kontrol ISPA",
        recordDate: "2026-12-10",
        endDate: null,
        severity: "mild",
        allergyStatus: null,
        symptoms: "Batuk pilek",
        diagnosis: "ISPA ringan",
        treatment: "Paracetamol drop bila demam",
        doctorName: "dr. Ratna, Sp.A",
        facilityName: "RSIA Harapan",
        followUpDate: "2026-12-20",
        notes: null,
        createdAt: "2026-12-10T00:00:00Z",
      },
      {
        id: "m4",
        recordType: "doctor_visit",
        title: "Kontrol Gigi Pertama",
        recordDate: "2026-12-12",
        endDate: null,
        severity: "mild",
        allergyStatus: null,
        symptoms: null,
        diagnosis: null,
        treatment: null,
        doctorName: null,
        facilityName: "Klinik Anak",
        followUpDate: "2026-12-16",
        notes: null,
        createdAt: "2026-12-12T00:00:00Z",
      },
    ];

    const allergies = getActiveAllergies(records);
    expect(allergies.length).toBe(1);
    expect(allergies[0]?.id).toBe("m1");

    const summary = summarizeMedicalHistory(records, "2026-12-14");
    expect(summary).toEqual({
      totalRecords: 4,
      activeAllergiesCount: 1,
      visitsCount: 2,
      upcomingFollowUp: {
        recordId: "m4",
        title: "Kontrol Gigi Pertama",
        followUpDate: "2026-12-16",
        facilityName: "Klinik Anak",
      },
    });
  });

  it("validates create and update medical record schemas", () => {
    expect(
      createMedicalRecordInput.safeParse({
        recordType: "illness",
        title: "Demam 3 hari",
        recordDate: "2026-12-10",
        endDate: "2026-12-13",
        severity: "moderate",
        symptoms: "Suhu 38.7C",
      }).success,
    ).toBe(true);

    // endDate earlier than recordDate must fail
    expect(
      createMedicalRecordInput.safeParse({
        recordType: "illness",
        title: "Demam",
        recordDate: "2026-12-10",
        endDate: "2026-12-08",
        severity: "mild",
      }).success,
    ).toBe(false);

    expect(
      updateMedicalRecordInput.safeParse({
        allergyStatus: "resolved",
        notes: "Sudah membaik setelah evaluasi dokter",
      }).success,
    ).toBe(true);
  });
});
