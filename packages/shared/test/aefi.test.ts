import { describe, expect, it } from "bun:test";
import {
  aefiInput,
  calculateNationalStatus,
  PRIMARY_TARGETS,
  BOOSTER_TARGETS,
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

  it("calculates primary and booster national vaccination status accurately", () => {
    // Case 1: Empty doses
    const emptyStatus = calculateNationalStatus([]);
    expect(emptyStatus.primaryCompleted).toBe(false);
    expect(emptyStatus.primaryCompletedCount).toBe(0);
    expect(emptyStatus.primaryTotalCount).toBe(21);
    expect(emptyStatus.boosterCompleted).toBe(false);
    expect(emptyStatus.boosterCompletedCount).toBe(0);
    expect(emptyStatus.boosterTotalCount).toBe(26);

    // Case 2: Partial primary
    const partialDoses = [
      { vaccineName: "Hepatitis B", doseNumber: 1, administeredDate: "2026-01-01" },
      { vaccineName: "BCG", doseNumber: 1, administeredDate: "2026-01-15" },
    ];
    const partialStatus = calculateNationalStatus(partialDoses);
    expect(partialStatus.primaryCompleted).toBe(false);
    expect(partialStatus.primaryCompletedCount).toBe(2);
    expect(partialStatus.primaryMissingDoses.length).toBe(19);

    // Case 3: Complete primary (all 21 primary doses)
    const allPrimaryDoses = PRIMARY_TARGETS.map((t) => ({
      vaccineName: t.name,
      doseNumber: t.dose,
      administeredDate: "2026-06-01",
    }));
    const primaryStatus = calculateNationalStatus(allPrimaryDoses);
    expect(primaryStatus.primaryCompleted).toBe(true);
    expect(primaryStatus.primaryCompletedCount).toBe(21);
    expect(primaryStatus.primaryMissingDoses.length).toBe(0);
    expect(primaryStatus.boosterCompleted).toBe(false);
    expect(primaryStatus.boosterCompletedCount).toBe(21);
    expect(primaryStatus.boosterMissingDoses.length).toBe(5);

    // Case 4: Complete booster (all 26 primary + booster doses)
    const allBoosterDoses = [
      ...allPrimaryDoses,
      ...BOOSTER_TARGETS.map((t) => ({
        vaccineName: t.name,
        doseNumber: t.dose,
        administeredDate: "2026-12-01",
      })),
    ];
    const boosterStatus = calculateNationalStatus(allBoosterDoses);
    expect(boosterStatus.primaryCompleted).toBe(true);
    expect(boosterStatus.boosterCompleted).toBe(true);
    expect(boosterStatus.boosterCompletedCount).toBe(26);
    expect(boosterStatus.boosterMissingDoses.length).toBe(0);
  });
});
