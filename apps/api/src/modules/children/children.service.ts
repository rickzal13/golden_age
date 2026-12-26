import { and, eq, inArray } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { children } from "../../lib/db/schema";
import { ForbiddenError, NotFoundError } from "../../lib/errors";
import {
  resolveFamilyOwnerIds,
  resolvePrimaryFamilyOwnerId,
} from "../family/family.service";
import { generateVaccinations } from "../vaccinations/vaccinations.service";
import type { CreateChildInput, UpdateChildInput } from "./children.schema";

type ChildInsert = InferInsertModel<typeof children>;

export async function listChildren(userId: string) {
  const db = getDb();
  const ownerIds = await resolveFamilyOwnerIds(userId);
  return db
    .select()
    .from(children)
    .where(and(inArray(children.parentId, ownerIds), eq(children.status, "active")))
    .orderBy(children.createdAt);
}

export async function getChild(childId: string, userId: string) {
  const db = getDb();
  const [child] = await db
    .select()
    .from(children)
    .where(and(eq(children.id, childId), eq(children.status, "active")))
    .limit(1);

  if (!child) throw new NotFoundError("Child not found");
  const ownerIds = await resolveFamilyOwnerIds(userId);
  if (!ownerIds.includes(child.parentId)) throw new ForbiddenError("Access denied");

  return child;
}

export async function createChild(userId: string, input: CreateChildInput) {
  const db = getDb();
  const ownerId = await resolvePrimaryFamilyOwnerId(userId);
  const values: ChildInsert = {
    parentId: ownerId,
    name: input.name,
    dateOfBirth: input.dateOfBirth,
    gender: input.gender,
  };
  if (input.photoUrl) values.photoUrl = input.photoUrl;
  if (input.birthWeightG != null) values.birthWeightG = input.birthWeightG;
  if (input.birthLengthCm != null) values.birthLengthCm = input.birthLengthCm.toString();
  if (input.birthBloodType) values.birthBloodType = input.birthBloodType;
  if (input.birthNotes) values.birthNotes = input.birthNotes;

  return db.transaction(async (tx) => {
    const [child] = await tx.insert(children).values(values).returning();
    if (!child) throw new Error("Failed to create child");
    await generateVaccinations(tx, child);
    return child;
  });
}

export async function updateChild(childId: string, userId: string, input: UpdateChildInput) {
  const db = getDb();

  const [existing] = await db
    .select({ id: children.id, parentId: children.parentId })
    .from(children)
    .where(and(eq(children.id, childId), eq(children.status, "active")))
    .limit(1);

  if (!existing) throw new NotFoundError("Child not found");
  const ownerIds = await resolveFamilyOwnerIds(userId);
  if (!ownerIds.includes(existing.parentId)) throw new ForbiddenError("Access denied");

  const set: Partial<ChildInsert> = { updatedAt: new Date() };
  if (input.name !== undefined) set.name = input.name;
  if (input.dateOfBirth !== undefined) set.dateOfBirth = input.dateOfBirth;
  if (input.gender !== undefined) set.gender = input.gender;
  if (input.photoUrl !== undefined) set.photoUrl = input.photoUrl;
  if (input.birthWeightG !== undefined) set.birthWeightG = input.birthWeightG;
  if (input.birthLengthCm !== undefined)
    set.birthLengthCm = input.birthLengthCm?.toString() ?? null;
  if (input.birthBloodType !== undefined) set.birthBloodType = input.birthBloodType;
  if (input.birthNotes !== undefined) set.birthNotes = input.birthNotes;

  const [updated] = await db.update(children).set(set).where(eq(children.id, childId)).returning();

  return updated;
}

export async function archiveChild(childId: string, parentId: string) {
  const db = getDb();

  const [existing] = await db
    .select({ id: children.id, parentId: children.parentId })
    .from(children)
    .where(and(eq(children.id, childId), eq(children.status, "active")))
    .limit(1);

  if (!existing) throw new NotFoundError("Child not found");
  if (existing.parentId !== parentId) throw new ForbiddenError("Access denied");

  await db
    .update(children)
    .set({ status: "archived", updatedAt: new Date() })
    .where(eq(children.id, childId));
}
