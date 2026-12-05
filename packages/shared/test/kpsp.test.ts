import { describe, expect, it } from "bun:test";
import {
  type ChildMilestoneItem,
  KPSP_AGES,
  calculateKpspResult,
  evaluateMilestoneRedFlags,
  getRecommendedKpspAge,
  getStimulationTipsForAge,
  submitKpspInput,
} from "../src";

describe("Phase 6b - Shared KPSP Screening Logic", () => {
  it("selects the appropriate KPSP age schedule for child age in months", () => {
    expect(getRecommendedKpspAge(1)).toBe(3);
    expect(getRecommendedKpspAge(3)).toBe(3);
    expect(getRecommendedKpspAge(5)).toBe(3);
    expect(getRecommendedKpspAge(6)).toBe(6);
    expect(getRecommendedKpspAge(14)).toBe(12);
    expect(getRecommendedKpspAge(18)).toBe(18);
    expect(getRecommendedKpspAge(35)).toBe(30);
    expect(getRecommendedKpspAge(65)).toBe(60);
    expect(KPSP_AGES.length).toBe(14);
  });

  it("calculates KPSP score and clinical interpretation accurately", () => {
    expect(calculateKpspResult(Array(10).fill(true))).toEqual({
      yesCount: 10,
      totalQuestions: 10,
      interpretation: "appropriate",
    });

    expect(calculateKpspResult([...Array(9).fill(true), false])).toEqual({
      yesCount: 9,
      totalQuestions: 10,
      interpretation: "appropriate",
    });

    expect(calculateKpspResult([...Array(8).fill(true), false, false])).toEqual({
      yesCount: 8,
      totalQuestions: 10,
      interpretation: "doubtful",
    });

    expect(calculateKpspResult([...Array(7).fill(true), false, false, false])).toEqual({
      yesCount: 7,
      totalQuestions: 10,
      interpretation: "doubtful",
    });

    expect(calculateKpspResult([...Array(6).fill(true), false, false, false, false])).toEqual({
      yesCount: 6,
      totalQuestions: 10,
      interpretation: "deviation",
    });
  });

  it("detects red flag alerts only for unachieved milestones past expected age", () => {
    const items: ChildMilestoneItem[] = [
      {
        id: "m1",
        code: "MS:0-3:GM-01",
        ageRange: "0-3",
        ageStartMonths: 0,
        ageEndMonths: 3,
        domain: "gross_motor",
        title: "Mengangkat Kepala",
        description: "desc",
        orderIndex: 1,
        achieved: false,
        achievedDate: null,
        notes: null,
      },
      {
        id: "m2",
        code: "MS:3-6:GM-01",
        ageRange: "3-6",
        ageStartMonths: 3,
        ageEndMonths: 6,
        domain: "gross_motor",
        title: "Berguling",
        description: "desc",
        orderIndex: 1,
        achieved: true,
        achievedDate: "2026-01-10",
        notes: null,
      },
      {
        id: "m3",
        code: "MS:6-9:GM-01",
        ageRange: "6-9",
        ageStartMonths: 6,
        ageEndMonths: 9,
        domain: "gross_motor",
        title: "Duduk Tanpa Penyangga",
        description: "desc",
        orderIndex: 1,
        achieved: false,
        achievedDate: null,
        notes: null,
      },
    ];

    const flagsAt7Months = evaluateMilestoneRedFlags(7, items);
    expect(flagsAt7Months.length).toBe(1);
    expect(flagsAt7Months[0]?.milestoneId).toBe("m1");
    expect(flagsAt7Months[0]?.severity).toBe("high");

    const flagsAt4Months = evaluateMilestoneRedFlags(4, items);
    expect(flagsAt4Months.length).toBe(1);
    expect(flagsAt4Months[0]?.severity).toBe("moderate");
  });

  it("returns age-appropriate stimulation tips and validates submission input", () => {
    const tips = getStimulationTipsForAge(8);
    expect(tips.length).toBeGreaterThan(0);
    expect(tips[0]?.domainLabel).toBeTruthy();

    expect(
      submitKpspInput.safeParse({
        ageMonths: 9,
        screeningDate: "2026-12-01",
        answers: Array(10).fill(true),
        notes: "Anak kooperatif saat pemeriksaan",
      }).success,
    ).toBe(true);

    expect(
      submitKpspInput.safeParse({
        ageMonths: 7,
        screeningDate: "2026-12-01",
        answers: Array(10).fill(true),
      }).success,
    ).toBe(false);
  });
});
