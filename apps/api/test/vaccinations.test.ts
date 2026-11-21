import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";
import { createDb } from "../src/lib/db";
import { children, users } from "../src/lib/db/schema";
import { createChild } from "../src/modules/children/children.service";
import {
  generateVaccinations,
  listVaccinations,
  updateVaccination,
} from "../src/modules/vaccinations/vaccinations.service";
const env = loadEnv();
const db = createDb(env);
const parentId = crypto.randomUUID();
let childId = "";
let recordId = "";
beforeAll(async () => {
  await db.insert(users).values({
    id: parentId,
    email: `vaccination-${parentId}@test.local`,
    fullName: "Vaccine test",
  });
});
afterAll(async () => {
  await db.delete(children).where(eq(children.parentId, parentId));
  await db.delete(users).where(eq(users.id, parentId));
});
describe("vaccination integration", () => {
  it("requires authentication at the endpoint", async () => {
    const res = await createApp(env).request(
      `/api/v1/children/${crypto.randomUUID()}/vaccinations`,
    );
    expect(res.status).toBe(401);
  });
  it("creates all schedules transactionally and generation is idempotent", async () => {
    const child = await createChild(parentId, {
      name: "Vaccine child",
      gender: "female",
      dateOfBirth: "2024-01-31",
    });
    childId = child.id;
    const first = await listVaccinations(childId, parentId);
    expect(first.doses.length).toBe(20);
    recordId = first.doses[0]?.id ?? "";
    await db.transaction((tx) => generateVaccinations(tx, child));
    expect((await listVaccinations(childId, parentId)).doses.length).toBe(20);
  });
  it("rejects another parent and mismatched record", async () => {
    await expect(listVaccinations(childId, crypto.randomUUID())).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      updateVaccination(childId, crypto.randomUUID(), parentId, { administeredDate: null }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("records, corrects and clears administration", async () => {
    await updateVaccination(childId, recordId, parentId, {
      administeredDate: "2024-02-01",
      location: "Clinic",
    });
    expect((await listVaccinations(childId, parentId)).summary.completed).toBe(1);
    await updateVaccination(childId, recordId, parentId, { administeredDate: "2024-02-02" });
    await updateVaccination(childId, recordId, parentId, { administeredDate: null });
    expect((await listVaccinations(childId, parentId)).summary.completed).toBe(0);
    await expect(
      updateVaccination(childId, recordId, parentId, { administeredDate: "2023-01-01" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
  it("preserves administration when DOB changes and rejects archived children", async () => {
    await updateVaccination(childId, recordId, parentId, { administeredDate: "2024-02-01" });
    await db.update(children).set({ dateOfBirth: "2024-01-30" }).where(eq(children.id, childId));
    expect(
      (await listVaccinations(childId, parentId)).doses.find((d) => d.id === recordId)
        ?.administeredDate,
    ).toBe("2024-02-01");
    await db.update(children).set({ status: "archived" }).where(eq(children.id, childId));
    await expect(listVaccinations(childId, parentId)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
