import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";
import { createDb } from "../src/lib/db";
import { children, users } from "../src/lib/db/schema";
import { createChild } from "../src/modules/children/children.service";
import {
  createNutritionLog,
  deleteNutritionLog,
  getNutritionOverview,
  updateNutritionLog,
} from "../src/modules/nutrition/nutrition.service";

const env = loadEnv();
const db = createDb(env);
const parentId = crypto.randomUUID();
let childId = "";
let createdLogId = "";

beforeAll(async () => {
  await db.insert(users).values({
    id: parentId,
    email: `nutrition-${parentId}@test.local`,
    fullName: "Nutrition test parent",
  });
  const child = await createChild(parentId, {
    name: "Nutrition baby",
    gender: "female",
    dateOfBirth: "2026-03-01",
  });
  childId = child.id;
});

afterAll(async () => {
  await db.delete(children).where(eq(children.parentId, parentId));
  await db.delete(users).where(eq(users.id, parentId));
});

describe("Phase 8 - Nutrition & MPASI Backend Integration", () => {
  it("requires authentication on nutrition endpoints", async () => {
    const res = await createApp(env).request(`/api/v1/children/${childId}/nutrition`);
    expect(res.status).toBe(401);
  });

  it("creates, reads, updates, and deletes nutrition logs with reaction tracking", async () => {
    const created = await createNutritionLog(childId, parentId, {
      logDate: "2026-12-01",
      loggedAt: "08:30",
      feedingType: "solid",
      mealSlot: "breakfast",
      foodName: "Bubur telur salmon",
      texture: "mashed",
      portion: "half",
      foodGroups: ["carbohydrate", "animal_protein", "fat_oil"],
      hasReaction: true,
      reactionNotes: "Bintik merah ringan di pipi",
    });

    expect(created.logs.length).toBe(1);
    expect(created.dailySummary.solidMealsCount).toBe(1);
    expect(created.dailySummary.reactionCount).toBe(1);
    expect(created.recentReactions.length).toBe(1);
    createdLogId = created.logs[0]?.id ?? "";
    expect(createdLogId).not.toBe("");

    const updated = await updateNutritionLog(childId, createdLogId, parentId, {
      portion: "finished",
      hasReaction: false,
    });

    expect(updated.logs[0]?.portion).toBe("finished");
    expect(updated.logs[0]?.hasReaction).toBe(false);
    expect(updated.recentReactions.length).toBe(0);

    const afterDelete = await deleteNutritionLog(childId, createdLogId, parentId);
    expect(afterDelete.logs.length).toBe(0);
  });

  it("rejects out-of-range dates and unauthorized parent access", async () => {
    await expect(
      createNutritionLog(childId, parentId, {
        logDate: "2025-01-01",
        loggedAt: "08:00",
        feedingType: "formula",
        volumeMl: 120,
        foodGroups: [],
        hasReaction: false,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const strangerId = crypto.randomUUID();
    await expect(getNutritionOverview(childId, strangerId)).rejects.toMatchObject({
      message: "Access denied",
    });
  });
});
