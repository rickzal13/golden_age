import { describe, expect, it } from "bun:test";
import {
  AGE_RANGE_DETAILS,
  DOMAIN_LABELS,
  getAgeRangeForMonths,
  milestoneDomains,
  updateMilestoneInput,
} from "../src/milestones";

describe("Phase 6a - Shared Milestone Definitions", () => {
  it("determines the correct age range from age in months", () => {
    expect(getAgeRangeForMonths(0)).toBe("0-3");
    expect(getAgeRangeForMonths(2.5)).toBe("0-3");
    expect(getAgeRangeForMonths(3)).toBe("3-6");
    expect(getAgeRangeForMonths(5.9)).toBe("3-6");
    expect(getAgeRangeForMonths(6)).toBe("6-9");
    expect(getAgeRangeForMonths(11)).toBe("9-12");
    expect(getAgeRangeForMonths(15)).toBe("12-18");
    expect(getAgeRangeForMonths(22)).toBe("18-24");
    expect(getAgeRangeForMonths(30)).toBe("24-36");
    expect(getAgeRangeForMonths(42)).toBe("36-48");
    expect(getAgeRangeForMonths(55)).toBe("48-60");
    expect(getAgeRangeForMonths(70)).toBe("48-60");
  });

  it("has valid metadata for all age ranges", () => {
    expect(Object.keys(AGE_RANGE_DETAILS).length).toBe(9);
    for (const [key, details] of Object.entries(AGE_RANGE_DETAILS)) {
      expect(details.key).toBe(key);
      expect(details.minMonths).toBeLessThan(details.maxMonths);
      expect(details.label.length).toBeGreaterThan(0);
    }
  });

  it("covers all 4 developmental domains with labels", () => {
    expect(milestoneDomains.length).toBe(4);
    for (const domain of milestoneDomains) {
      expect(DOMAIN_LABELS[domain]).toBeDefined();
    }
  });

  it("validates updateMilestoneInput schema", () => {
    const valid1 = updateMilestoneInput.parse({
      achieved: true,
      achievedDate: "2026-05-15",
      notes: "Bisa melompat dengan kedua kaki",
    });
    expect(valid1.achieved).toBe(true);
    expect(valid1.achievedDate).toBe("2026-05-15");

    const valid2 = updateMilestoneInput.parse({
      achieved: false,
      achievedDate: null,
      notes: null,
    });
    expect(valid2.achieved).toBe(false);

    expect(() =>
      updateMilestoneInput.parse({
        achieved: true,
        achievedDate: "not-a-date",
      }),
    ).toThrow();
  });
});
