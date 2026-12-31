import { describe, expect, it } from "bun:test";
import {
  completeStimulationSessionSchema,
  submitStimulationCheckinSchema,
} from "@golden-age/shared";
import {
  buildStimulationSummary,
  calculatePrioritySkills,
  getQuestionsForAge,
  selectDailyMissions,
} from "../src/modules/stimulation/stimulation.service";

describe("stimulation module business logic", () => {
  it("gates check-in questions appropriately by age", () => {
    const infant = getQuestionsForAge(6).map((q) => q.code);
    expect(infant).toContain("q_serve_return");
    expect(infant).toContain("bio_sleep");
    expect(infant).toContain("bio_screen");
    expect(infant).not.toContain("q_turn_taking");
    expect(infant).not.toContain("q_independence");

    const toddler = getQuestionsForAge(30).map((q) => q.code);
    expect(toddler).toContain("q_patience");
    expect(toddler).toContain("q_turn_taking");
    expect(toddler).toContain("q_emotion");
    expect(toddler).toContain("q_transition");
    expect(toddler).not.toContain("q_serve_return");
  });

  it("calculates priority skills plus biological and overstimulation flags", () => {
    const result = calculatePrioritySkills(
      [
        { questionCode: "bio_sleep", score: 2 },
        { questionCode: "bio_screen", score: 1 },
        { questionCode: "q_patience", score: 2 },
        { questionCode: "q_focus", score: 2 },
        { questionCode: "q_emotion", score: 1 },
      ],
      28,
    );

    expect(result.hasBiologicalFlag).toBe(true);
    expect(result.hasOverstimulationFlag).toBe(true);
    expect(result.prioritySkills).toContain("patience");
    expect(result.prioritySkills).toContain("focus");
    expect(result.prioritySkills.length).toBeLessThanOrEqual(3);
  });

  it("falls back to age-appropriate default priorities when all scores are 0", () => {
    const infant = calculatePrioritySkills([{ questionCode: "bio_sleep", score: 0 }], 5);
    expect(infant.prioritySkills).toEqual(["serve_return", "co_regulation", "sensory"]);
    expect(infant.hasBiologicalFlag).toBe(false);
    expect(infant.hasOverstimulationFlag).toBe(false);
  });

  it("selects 3 deterministic age-appropriate daily missions", () => {
    const first = selectDailyMissions("child-1", 24, ["patience", "focus", "emotion_regulation"], "2026-12-31");
    const second = selectDailyMissions("child-1", 24, ["patience", "focus", "emotion_regulation"], "2026-12-31");

    expect(first.length).toBe(3);
    expect(first.map((m) => m.code)).toEqual(second.map((m) => m.code));
    expect(new Set(first.map((m) => m.code)).size).toBe(3);
  });

  it("never assigns older-child activities (like walking) to a 0-month-old infant", () => {
    for (const age of [0, 2, 4, 6, 9, 12, 18, 24, 36, 48]) {
      const missions = selectDailyMissions(
        "infant-check",
        age,
        ["serve_return", "co_regulation", "sensory"],
        "2026-12-31",
      );
      expect(missions.length).toBe(3);
      for (const m of missions) {
        expect(age).toBeGreaterThanOrEqual(m.minMonths);
        expect(age).toBeLessThanOrEqual(m.maxMonths);
      }
    }
    const newborn = selectDailyMissions(
      "newborn-1",
      0,
      ["serve_return", "co_regulation", "sensory"],
      "2026-12-31",
    );
    expect(newborn.map((m) => m.code)).not.toContain("stim-sen-walk");
  });

  it("builds 7-day summary with streak and average patience rating", () => {
    const today = "2026-12-31";
    const summary = buildStimulationSummary(
      [
        {
          missionCode: "stim-pat-123",
          skillTag: "patience",
          patienceRating: 3,
          durationMinutes: 5,
          playedAt: new Date("2026-12-31T03:00:00Z"),
        },
        {
          missionCode: "stim-foc-sort",
          skillTag: "focus",
          patienceRating: 2,
          durationMinutes: 10,
          playedAt: new Date("2026-12-30T03:00:00Z"),
        },
        {
          missionCode: "stim-emo-bubble",
          skillTag: "emotion_regulation",
          patienceRating: 1,
          durationMinutes: 5,
          playedAt: new Date("2026-12-20T03:00:00Z"),
        },
      ],
      today,
    );

    expect(summary.todayCompletedCount).toBe(1);
    expect(summary.sessionsLast7Days).toBe(2);
    expect(summary.totalMinutesLast7Days).toBe(15);
    expect(summary.streakDays).toBe(2);
    expect(summary.averagePatienceRating).toBe(2.5);
    expect(summary.skillCountsLast7Days.patience).toBe(1);
    expect(summary.skillCountsLast7Days.focus).toBe(1);
  });

  it("validates check-in and session schemas strictly", () => {
    expect(() =>
      submitStimulationCheckinSchema.parse({
        responses: [{ questionCode: "q_patience", score: 3 }],
      }),
    ).toThrow();

    expect(() =>
      completeStimulationSessionSchema.parse({
        missionCode: "stim-pat-123",
        title: "Count 1-2-3",
        domain: "social_emotional",
        skillTag: "patience",
        durationMinutes: 5,
        patienceRating: 4,
      }),
    ).toThrow();
  });
});
