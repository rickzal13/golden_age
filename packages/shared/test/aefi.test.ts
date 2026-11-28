import { describe, expect, it } from "bun:test";
import {
  aefiInput,
  calculateNationalStatus,
  IDL_TARGETS,
  IBL_BOOSTER_TARGETS,
} from "../src/vaccinations";

describe("Phase 5b - AEFI & National Status", () => {
  it("validates AEFI input schema correctly", () => {
    // Valid input
    const valid = aefiInput.safeParse({
      symptoms: ["fever", "swelling_redness"],
      temperatureCelsius: 38.5,
      severity: "mild",
      onsetHours: 4,
      careGiven: "Diberi kompres hangat dan paracetamol drop",
      notes: "Demam turun dalam 6 jam",
    });
    expect(valid.success).toBe(true);

    // Rejects empty symptoms
    const emptySymptoms = aefiInput.safeParse({
      symptoms: [],
      severity: "mild",
    });
    expect(emptySymptoms.success).toBe(false);

    // Rejects invalid temperature
    const invalidTemp = aefiInput.safeParse({
      symptoms: ["fever"],
      temperatureCelsius: 48,
    });
    expect(invalidTemp.success).toBe(false);

    // Accepts minimal valid payload
    const minimal = aefiInput.safeParse({
      symptoms: ["skin_rash"],
    });
    expect(minimal.success).toBe(true);
    if (minimal.success) {
      expect(minimal.data.severity).toBe("mild");
    }
  });

  it("calculates IDL and IBL national vaccination status accurately", () => {
    // Case 1: Empty doses
    const emptyStatus = calculateNationalStatus([]);
    expect(emptyStatus.idlCompleted).toBe(false);
    expect(emptyStatus.idlCompletedCount).toBe(0);
    expect(emptyStatus.idlTotalCount).toBe(16);
    expect(emptyStatus.iblCompleted).toBe(false);
    expect(emptyStatus.iblCompletedCount).toBe(0);
    expect(emptyStatus.iblTotalCount).toBe(20);

    // Case 2: Partial IDL
    const partialDoses = [
      { vaccineName: "Hepatitis B-0", doseNumber: 1, administeredDate: "2026-01-01" },
      { vaccineName: "BCG", doseNumber: 1, administeredDate: "2026-01-15" },
    ];
    const partialStatus = calculateNationalStatus(partialDoses);
    expect(partialStatus.idlCompleted).toBe(false);
    expect(partialStatus.idlCompletedCount).toBe(2);
    expect(partialStatus.idlMissingDoses.length).toBe(14);

    // Case 3: Complete IDL (all 16 infant doses)
    const allIdlDoses = IDL_TARGETS.map((t) => ({
      vaccineName: t.name,
      doseNumber: t.dose,
      administeredDate: "2026-06-01",
    }));
    const idlStatus = calculateNationalStatus(allIdlDoses);
    expect(idlStatus.idlCompleted).toBe(true);
    expect(idlStatus.idlCompletedCount).toBe(16);
    expect(idlStatus.idlMissingDoses.length).toBe(0);
    expect(idlStatus.iblCompleted).toBe(false);
    expect(idlStatus.iblCompletedCount).toBe(16);
    expect(idlStatus.iblMissingDoses.length).toBe(4);

    // Case 4: Complete IBL (all 20 infant + baduta doses)
    const allIblDoses = [
      ...allIdlDoses,
      ...IBL_BOOSTER_TARGETS.map((t) => ({
        vaccineName: t.name,
        doseNumber: t.dose,
        administeredDate: "2026-12-01",
      })),
    ];
    const iblStatus = calculateNationalStatus(allIblDoses);
    expect(iblStatus.idlCompleted).toBe(true);
    expect(iblStatus.iblCompleted).toBe(true);
    expect(iblStatus.iblCompletedCount).toBe(20);
    expect(iblStatus.iblMissingDoses.length).toBe(0);
  });
});
