import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";
import { createDb } from "../src/lib/db";
import { children, users } from "../src/lib/db/schema";
import { createChild } from "../src/modules/children/children.service";
import {
  deleteKpspScreening,
  getKpspOverview,
  submitKpspScreening,
} from "../src/modules/kpsp/kpsp.service";

const env = loadEnv();
const db = createDb(env);
const parentId = crypto.randomUUID();
let childId = "";
let createdScreeningId = "";

beforeAll(async () => {
  await db.insert(users).values({
    id: parentId,
    email: `kpsp-${parentId}@test.local`,
    fullName: "KPSP test parent",
  });
  const child = await createChild(parentId, {
    name: "KPSP baby",
    gender: "male",
    dateOfBirth: "2025-06-01",
  });
  childId = child.id;
});

afterAll(async () => {
  await db.delete(children).where(eq(children.parentId, parentId));
  await db.delete(users).where(eq(users.id, parentId));
});

describe("Phase 6b - KPSP Screening Backend Integration", () => {
  it("requires authentication on KPSP endpoints", async () => {
    const res = await createApp(env).request(`/api/v1/children/${childId}/kpsp`);
    expect(res.status).toBe(401);
  });

  it("retrieves KPSP overview with seeded questions, red flags, and stimulation tips", async () => {
    const overview = await getKpspOverview(childId, parentId);
    expect(overview.questionGroups.length).toBe(14);
    expect(overview.recommendedKpspAge).toBeGreaterThanOrEqual(3);
    expect(overview.stimulationTips.length).toBeGreaterThan(0);
    expect(Array.isArray(overview.redFlags)).toBe(true);
  });

  it("submits KPSP screening, calculates score, and deletes record", async () => {
    const submitted = await submitKpspScreening(childId, parentId, {
      ageMonths: 9,
      screeningDate: "2026-03-10",
      answers: [true, true, true, true, true, true, true, true, false, false],
      notes: "Perlu stimulasi merangkak",
    });

    expect(submitted.screenings.length).toBe(1);
    expect(submitted.latestScreening?.yesCount).toBe(8);
    expect(submitted.latestScreening?.interpretation).toBe("doubtful");
    createdScreeningId = submitted.latestScreening?.id ?? "";
    expect(createdScreeningId).not.toBe("");

    const afterDelete = await deleteKpspScreening(childId, createdScreeningId, parentId);
    expect(afterDelete.screenings.length).toBe(0);
  });

  it("rejects mismatched answer counts or unauthorized parent access", async () => {
    await expect(
      submitKpspScreening(childId, parentId, {
        ageMonths: 9,
        screeningDate: "2026-03-10",
        answers: [true, false],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const strangerId = crypto.randomUUID();
    await expect(getKpspOverview(childId, strangerId)).rejects.toMatchObject({
      message: "Access denied",
    });
  });
});
