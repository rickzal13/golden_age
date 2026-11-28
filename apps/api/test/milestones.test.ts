import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";
import { createDb } from "../src/lib/db";
import { children, users } from "../src/lib/db/schema";
import { createChild } from "../src/modules/children/children.service";
import {
  getMilestonesOverview,
  updateMilestoneRecord,
} from "../src/modules/milestones/milestones.service";

const env = loadEnv();
const db = createDb(env);
const parentId = crypto.randomUUID();
let childId = "";
let sampleMilestoneId = "";

beforeAll(async () => {
  await db.insert(users).values({
    id: parentId,
    email: `milestones-${parentId}@test.local`,
    fullName: "Milestone test parent",
  });
  const child = await createChild(parentId, {
    name: "Milestone baby",
    gender: "female",
    dateOfBirth: "2024-06-01",
  });
  childId = child.id;
});

afterAll(async () => {
  await db.delete(children).where(eq(children.parentId, parentId));
  await db.delete(users).where(eq(users.id, parentId));
});

describe("Phase 6a - Milestone Backend Integration", () => {
  it("requires authentication at the API endpoint", async () => {
    const res = await createApp(env).request(`/api/v1/children/${childId}/milestones`);
    expect(res.status).toBe(401);
  });

  it("retrieves milestones overview with all age groups and domain summaries", async () => {
    const overview = await getMilestonesOverview(childId, parentId);
    expect(overview.childAgeMonths).toBeGreaterThan(0);
    expect(overview.ageGroups.length).toBe(9);
    expect(overview.summary.totalMilestones).toBeGreaterThanOrEqual(36);
    expect(overview.summary.byDomain.gross_motor).toBeDefined();
    expect(overview.summary.byDomain.fine_motor).toBeDefined();
    expect(overview.summary.byDomain.language).toBeDefined();
    expect(overview.summary.byDomain.social_emotional).toBeDefined();

    const firstItem = overview.ageGroups[0]?.milestones[0];
    expect(firstItem).toBeDefined();
    sampleMilestoneId = firstItem?.id ?? "";
  });

  it("updates milestone record with achievement, date, and notes", async () => {
    expect(sampleMilestoneId).not.toBe("");
    const updated = await updateMilestoneRecord(childId, sampleMilestoneId, parentId, {
      achieved: true,
      achievedDate: "2024-08-15",
      notes: "Bisa mengangkat kepala dengan baik",
    });

    const targetItem = updated.ageGroups
      .flatMap((g) => g.milestones)
      .find((m) => m.id === sampleMilestoneId);

    expect(targetItem).toBeDefined();
    expect(targetItem?.achieved).toBe(true);
    expect(targetItem?.achievedDate).toBe("2024-08-15");
    expect(targetItem?.notes).toBe("Bisa mengangkat kepala dengan baik");
    expect(updated.summary.totalAchieved).toBeGreaterThanOrEqual(1);

    // Uncheck / set achieved to false
    const reset = await updateMilestoneRecord(childId, sampleMilestoneId, parentId, {
      achieved: false,
      achievedDate: null,
      notes: null,
    });
    const resetItem = reset.ageGroups
      .flatMap((g) => g.milestones)
      .find((m) => m.id === sampleMilestoneId);

    expect(resetItem?.achieved).toBe(false);
  });

  it("prevents unauthorized parent access", async () => {
    const strangerId = crypto.randomUUID();
    await expect(getMilestonesOverview(childId, strangerId)).rejects.toMatchObject({
      message: "Access denied",
    });
  });
});
