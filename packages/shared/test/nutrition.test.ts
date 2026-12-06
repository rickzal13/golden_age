import { describe, expect, it } from "bun:test";
import {
  type NutritionLogItem,
  calculateDailyNutritionSummary,
  createNutritionLogInput,
  getNutritionGuidanceForAge,
  updateNutritionLogInput,
} from "../src";

describe("Phase 8 - Shared Nutrition & MPASI Logic", () => {
  it("returns age-appropriate feeding guidance across age brackets", () => {
    expect(getNutritionGuidanceForAge(4).ageLabel).toBe("0–5 Bulan");
    expect(getNutritionGuidanceForAge(7).ageLabel).toBe("6–8 Bulan");
    expect(getNutritionGuidanceForAge(10).ageLabel).toBe("9–11 Bulan");
    expect(getNutritionGuidanceForAge(18).ageLabel).toBe("12–23 Bulan");
    expect(getNutritionGuidanceForAge(30).ageLabel).toBe("24+ Bulan");
  });

  it("summarizes daily milk volume, breastfeeding duration, meals, food groups, and reactions", () => {
    const logs: NutritionLogItem[] = [
      {
        id: "1",
        logDate: "2026-12-06",
        loggedAt: "07:00",
        feedingType: "breastmilk",
        mealSlot: null,
        foodName: null,
        texture: null,
        portion: null,
        foodGroups: [],
        volumeMl: null,
        durationMinutes: 20,
        breastSide: "both",
        hasReaction: false,
        reactionNotes: null,
        notes: null,
        createdAt: "2026-12-06T00:00:00Z",
      },
      {
        id: "2",
        logDate: "2026-12-06",
        loggedAt: "09:30",
        feedingType: "solid",
        mealSlot: "breakfast",
        foodName: "Bubur hati ayam bayam",
        texture: "mashed",
        portion: "finished",
        foodGroups: ["carbohydrate", "animal_protein", "vegetable_fruit", "fat_oil"],
        volumeMl: null,
        durationMinutes: null,
        breastSide: null,
        hasReaction: false,
        reactionNotes: null,
        notes: null,
        createdAt: "2026-12-06T02:30:00Z",
      },
      {
        id: "3",
        logDate: "2026-12-06",
        loggedAt: "13:00",
        feedingType: "formula",
        mealSlot: null,
        foodName: "Susu pertumbuhan",
        texture: null,
        portion: null,
        foodGroups: [],
        volumeMl: 150,
        durationMinutes: null,
        breastSide: null,
        hasReaction: true,
        reactionNotes: "Ruam ringan di pipi",
        notes: null,
        createdAt: "2026-12-06T06:00:00Z",
      },
    ];

    const summary = calculateDailyNutritionSummary(logs);
    expect(summary).toEqual({
      totalLogs: 3,
      breastfeedingSessions: 1,
      breastfeedingMinutes: 20,
      milkVolumeMl: 150,
      solidMealsCount: 1,
      foodGroupsCovered: ["carbohydrate", "animal_protein", "vegetable_fruit", "fat_oil"],
      reactionCount: 1,
    });
  });

  it("validates create and update nutrition log schemas", () => {
    expect(
      createNutritionLogInput.safeParse({
        logDate: "2026-12-06",
        loggedAt: "12:15",
        feedingType: "solid",
        mealSlot: "lunch",
        foodName: "Nasi tim telur ikan",
        texture: "mashed",
        portion: "half",
        foodGroups: ["carbohydrate", "animal_protein"],
        hasReaction: false,
      }).success,
    ).toBe(true);

    expect(
      createNutritionLogInput.safeParse({
        logDate: "2026-12-06",
        loggedAt: "25:99",
        feedingType: "solid",
      }).success,
    ).toBe(false);

    expect(
      updateNutritionLogInput.safeParse({
        portion: "finished",
        hasReaction: true,
        reactionNotes: "Gatal ringan",
      }).success,
    ).toBe(true);
  });
});
