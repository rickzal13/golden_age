import {
  type BreastSide,
  type CreateNutritionLogInput,
  type FeedingType,
  type FoodGroup,
  type FoodTexture,
  type MealPortion,
  type MealSlot,
  type NutritionLogItem,
  type NutritionOverview,
  type UpdateNutritionLogInput,
  calculateAgeMonths,
  calculateDailyNutritionSummary,
  getNutritionGuidanceForAge,
  validDate,
} from "@golden-age/shared";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { nutritionLogs } from "../../lib/db/schema";
import { NotFoundError, ValidationError } from "../../lib/errors";
import { getChild } from "../children/children.service";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function mapNutritionRow(row: typeof nutritionLogs.$inferSelect): NutritionLogItem {
  return {
    id: row.id,
    logDate: row.logDate,
    loggedAt: row.loggedAt,
    feedingType: row.feedingType as FeedingType,
    mealSlot: (row.mealSlot as MealSlot | null) ?? null,
    foodName: row.foodName ?? null,
    texture: (row.texture as FoodTexture | null) ?? null,
    portion: (row.portion as MealPortion | null) ?? null,
    foodGroups: (row.foodGroups as FoodGroup[]) ?? [],
    volumeMl: row.volumeMl ?? null,
    durationMinutes: row.durationMinutes ?? null,
    breastSide: (row.breastSide as BreastSide | null) ?? null,
    hasReaction: row.hasReaction,
    reactionNotes: row.reactionNotes ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function ensureValidLogDate(logDate: string, dateOfBirth: string) {
  const today = todayJakarta();
  if (logDate < dateOfBirth || logDate > today) {
    throw new ValidationError("Tanggal catatan nutrisi harus antara tanggal lahir dan hari ini");
  }
}

export async function getNutritionOverview(
  childId: string,
  parentId: string,
  requestedDate?: string,
): Promise<NutritionOverview> {
  const child = await getChild(childId, parentId);
  const selectedDate = requestedDate || todayJakarta();

  if (!validDate(selectedDate)) {
    throw new ValidationError("Format tanggal harus YYYY-MM-DD");
  }

  const db = getDb();
  const [dateRows, reactionRows] = await Promise.all([
    db
      .select()
      .from(nutritionLogs)
      .where(and(eq(nutritionLogs.childId, childId), eq(nutritionLogs.logDate, selectedDate)))
      .orderBy(desc(nutritionLogs.loggedAt), desc(nutritionLogs.createdAt)),
    db
      .select()
      .from(nutritionLogs)
      .where(and(eq(nutritionLogs.childId, childId), eq(nutritionLogs.hasReaction, true)))
      .orderBy(desc(nutritionLogs.logDate), desc(nutritionLogs.loggedAt))
      .limit(5),
  ]);

  const childAgeMonths = calculateAgeMonths(new Date(child.dateOfBirth));
  const logs = dateRows.map(mapNutritionRow);

  return {
    childAgeMonths,
    selectedDate,
    guidance: getNutritionGuidanceForAge(childAgeMonths),
    dailySummary: calculateDailyNutritionSummary(logs),
    logs,
    recentReactions: reactionRows.map(mapNutritionRow),
  };
}

export async function createNutritionLog(
  childId: string,
  parentId: string,
  input: CreateNutritionLogInput,
): Promise<NutritionOverview> {
  const child = await getChild(childId, parentId);
  ensureValidLogDate(input.logDate, child.dateOfBirth);

  await getDb()
    .insert(nutritionLogs)
    .values({
      childId,
      logDate: input.logDate,
      loggedAt: input.loggedAt,
      feedingType: input.feedingType,
      mealSlot: input.mealSlot ?? null,
      foodName: input.foodName ?? null,
      texture: input.texture ?? null,
      portion: input.portion ?? null,
      foodGroups: input.foodGroups ?? [],
      volumeMl: input.volumeMl ?? null,
      durationMinutes: input.durationMinutes ?? null,
      breastSide: input.breastSide ?? null,
      hasReaction: input.hasReaction ?? false,
      reactionNotes: input.hasReaction ? (input.reactionNotes ?? null) : null,
      notes: input.notes ?? null,
      createdBy: parentId,
    });

  return getNutritionOverview(childId, parentId, input.logDate);
}

export async function updateNutritionLog(
  childId: string,
  logId: string,
  parentId: string,
  input: UpdateNutritionLogInput,
): Promise<NutritionOverview> {
  const child = await getChild(childId, parentId);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(nutritionLogs)
    .where(and(eq(nutritionLogs.id, logId), eq(nutritionLogs.childId, childId)));

  if (!existing) {
    throw new NotFoundError("Nutrition log record not found");
  }

  const targetDate = input.logDate ?? existing.logDate;
  ensureValidLogDate(targetDate, child.dateOfBirth);

  const nextHasReaction = input.hasReaction ?? existing.hasReaction;

  const [updated] = await db
    .update(nutritionLogs)
    .set({
      ...(input.logDate !== undefined ? { logDate: input.logDate } : {}),
      ...(input.loggedAt !== undefined ? { loggedAt: input.loggedAt } : {}),
      ...(input.feedingType !== undefined ? { feedingType: input.feedingType } : {}),
      ...(input.mealSlot !== undefined ? { mealSlot: input.mealSlot } : {}),
      ...(input.foodName !== undefined ? { foodName: input.foodName } : {}),
      ...(input.texture !== undefined ? { texture: input.texture } : {}),
      ...(input.portion !== undefined ? { portion: input.portion } : {}),
      ...(input.foodGroups !== undefined ? { foodGroups: input.foodGroups } : {}),
      ...(input.volumeMl !== undefined ? { volumeMl: input.volumeMl } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.breastSide !== undefined ? { breastSide: input.breastSide } : {}),
      hasReaction: nextHasReaction,
      reactionNotes: nextHasReaction
        ? input.reactionNotes !== undefined
          ? input.reactionNotes
          : existing.reactionNotes
        : null,
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(nutritionLogs.id, logId), eq(nutritionLogs.childId, childId)))
    .returning();

  return getNutritionOverview(childId, parentId, updated?.logDate ?? targetDate);
}

export async function deleteNutritionLog(
  childId: string,
  logId: string,
  parentId: string,
): Promise<NutritionOverview> {
  await getChild(childId, parentId);

  const [deleted] = await getDb()
    .delete(nutritionLogs)
    .where(and(eq(nutritionLogs.id, logId), eq(nutritionLogs.childId, childId)))
    .returning();

  if (!deleted) {
    throw new NotFoundError("Nutrition log record not found");
  }

  return getNutritionOverview(childId, parentId, deleted.logDate);
}
