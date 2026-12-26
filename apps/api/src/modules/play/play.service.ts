import {
  type AgeRangeKey,
  type AiGeneratedActivity,
  type ChildPlayPreferences,
  type CreatePlayLogInput,
  type GenerateAiPlayInput,
  type MilestoneDomain,
  type PlayActivity,
  type PlayLogItem,
  type PlayMode,
  type PlayOverview,
  type PlayReaction,
  type UpdatePlayPreferencesInput,
  buildWeeklyCalmSummary,
  calculateAgeMonths,
  getAgeRangeForMonths,
  milestoneDomains,
  selectRecommendedActivities,
} from "@golden-age/shared";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../lib/db";
import {
  childMilestoneRecords,
  childPlayPreferences,
  children,
  developmentalMilestones,
  playActivities,
  playLogs,
} from "../../lib/db/schema";
import { AppError, NotFoundError } from "../../lib/errors";
import { chatCompletion } from "../../lib/llm";

const aiActivitySchema = z.object({
  titleId: z.string().min(1).max(200),
  titleEn: z.string().min(1).max(200),
  domain: z.enum(milestoneDomains),
  durationMinutes: z.number().int().min(3).max(45).default(10),
  materials: z.array(z.string().min(1)).min(1).max(8),
  stepsId: z.array(z.string().min(1)).min(2).max(5),
  stepsEn: z.array(z.string().min(1)).min(2).max(5),
  safetyNoteId: z.string().min(1).max(400),
  safetyNoteEn: z.string().min(1).max(400),
  whyItMattersId: z.string().min(1).max(400),
  whyItMattersEn: z.string().min(1).max(400),
});

async function assertChildOwner(childId: string, userId: string) {
  const [child] = await getDb()
    .select({
      id: children.id,
      name: children.name,
      dateOfBirth: children.dateOfBirth,
      parentId: children.parentId,
    })
    .from(children)
    .where(and(eq(children.id, childId), eq(children.parentId, userId)))
    .limit(1);

  if (!child) {
    throw new NotFoundError("Child not found");
  }
  return child;
}

function mapActivity(row: typeof playActivities.$inferSelect): PlayActivity {
  return {
    id: row.id,
    code: row.code,
    ageRange: row.ageRange as AgeRangeKey,
    domain: row.domain as MilestoneDomain,
    titleId: row.titleId,
    titleEn: row.titleEn,
    summaryId: row.summaryId,
    summaryEn: row.summaryEn,
    stepsId: Array.isArray(row.stepsId) ? row.stepsId : [],
    stepsEn: Array.isArray(row.stepsEn) ? row.stepsEn : [],
    materialsId: row.materialsId,
    materialsEn: row.materialsEn,
    whyItMattersId: row.whyItMattersId,
    whyItMattersEn: row.whyItMattersEn,
    durationMinutes: row.durationMinutes,
    milestoneCodes: Array.isArray(row.milestoneCodes) ? row.milestoneCodes : [],
    mode: row.mode as PlayMode,
  };
}

function mapLog(row: typeof playLogs.$inferSelect): PlayLogItem {
  return {
    id: row.id,
    activityId: row.activityId,
    customTitle: row.customTitle,
    domain: row.domain as MilestoneDomain,
    reaction: row.reaction as PlayReaction,
    notes: row.notes,
    durationMinutes: row.durationMinutes,
    playedAt: row.playedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

async function computePriorityDomains(
  childId: string,
  ageRange: AgeRangeKey,
): Promise<MilestoneDomain[]> {
  const db = getDb();

  const definitions = await db
    .select({ id: developmentalMilestones.id, domain: developmentalMilestones.domain })
    .from(developmentalMilestones)
    .where(eq(developmentalMilestones.ageRange, ageRange));

  if (!definitions.length) {
    return [...milestoneDomains];
  }

  const records = await db
    .select({
      milestoneId: childMilestoneRecords.milestoneId,
      achieved: childMilestoneRecords.achieved,
    })
    .from(childMilestoneRecords)
    .where(eq(childMilestoneRecords.childId, childId));

  const achievedIds = new Set(records.filter((r) => r.achieved).map((r) => r.milestoneId));
  const pendingCounts: Record<MilestoneDomain, number> = {
    gross_motor: 0,
    fine_motor: 0,
    language: 0,
    social_emotional: 0,
  };

  for (const def of definitions) {
    if (!achievedIds.has(def.id)) {
      const domain = def.domain as MilestoneDomain;
      if (domain in pendingCounts) pendingCounts[domain] += 1;
    }
  }

  return [...milestoneDomains].sort((a, b) => pendingCounts[b] - pendingCounts[a]);
}

export async function getPlayOverview(childId: string, userId: string): Promise<PlayOverview> {
  const child = await assertChildOwner(childId, userId);
  const ageMonths = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));
  const ageRange = getAgeRangeForMonths(ageMonths);

  const db = getDb();

  const [activityRows, logRows, prefRows, priorityDomains] = await Promise.all([
    db.select().from(playActivities).orderBy(asc(playActivities.ageRange), asc(playActivities.code)),
    db
      .select()
      .from(playLogs)
      .where(eq(playLogs.childId, childId))
      .orderBy(desc(playLogs.playedAt))
      .limit(50),
    db
      .select()
      .from(childPlayPreferences)
      .where(eq(childPlayPreferences.childId, childId))
      .limit(1),
    computePriorityDomains(childId, ageRange),
  ]);

  const catalog = activityRows.map(mapActivity);
  const recentLogs = logRows.map(mapLog);
  const recommended = selectRecommendedActivities(catalog, {
    ageRange,
    priorityDomains,
    recentLogs,
    limit: 3,
  });

  const prefRow = prefRows[0];
  const preferences: ChildPlayPreferences = {
    dailyTelegramPlay: prefRow?.dailyTelegramPlay ?? false,
    screenTimeLimitMinutes: prefRow?.screenTimeLimitMinutes ?? 10,
  };

  return {
    childAgeMonths: ageMonths,
    ageRange,
    isUnderTwo: ageMonths < 24,
    recommended,
    catalog,
    priorityDomains,
    recentLogs: recentLogs.slice(0, 20),
    weeklySummary: buildWeeklyCalmSummary(recentLogs),
    preferences,
  };
}

export async function createPlayLog(
  childId: string,
  userId: string,
  input: CreatePlayLogInput,
): Promise<PlayOverview> {
  await assertChildOwner(childId, userId);
  const db = getDb();

  if (input.activityId) {
    const [exists] = await db
      .select({ id: playActivities.id })
      .from(playActivities)
      .where(eq(playActivities.id, input.activityId))
      .limit(1);
    if (!exists) {
      throw new NotFoundError("Play activity not found");
    }
  }

  await db.insert(playLogs).values({
    childId,
    activityId: input.activityId ?? null,
    customTitle: input.customTitle,
    domain: input.domain,
    reaction: input.reaction,
    notes: input.notes ?? null,
    durationMinutes: input.durationMinutes,
    createdBy: userId,
  });

  return getPlayOverview(childId, userId);
}

export async function deletePlayLog(
  childId: string,
  logId: string,
  userId: string,
): Promise<PlayOverview> {
  await assertChildOwner(childId, userId);
  await getDb()
    .delete(playLogs)
    .where(and(eq(playLogs.id, logId), eq(playLogs.childId, childId)));
  return getPlayOverview(childId, userId);
}

export async function updatePlayPreferences(
  childId: string,
  userId: string,
  input: UpdatePlayPreferencesInput,
): Promise<PlayOverview> {
  await assertChildOwner(childId, userId);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(childPlayPreferences)
    .where(eq(childPlayPreferences.childId, childId))
    .limit(1);

  if (existing) {
    await db
      .update(childPlayPreferences)
      .set({
        dailyTelegramPlay: input.dailyTelegramPlay ?? existing.dailyTelegramPlay,
        screenTimeLimitMinutes: input.screenTimeLimitMinutes ?? existing.screenTimeLimitMinutes,
        updatedAt: new Date(),
      })
      .where(eq(childPlayPreferences.childId, childId));
  } else {
    await db.insert(childPlayPreferences).values({
      childId,
      dailyTelegramPlay: input.dailyTelegramPlay ?? false,
      screenTimeLimitMinutes: input.screenTimeLimitMinutes ?? 10,
    });
  }

  return getPlayOverview(childId, userId);
}

export function buildSafetyPrompt(ageMonths: number, priorityDomains: MilestoneDomain[]): string {
  const chokingRule =
    ageMonths < 36
      ? "Because the child is under 36 months, NEVER suggest small choking hazards, marbles, coins, buttons, batteries, sharp scissors, thin plastic bags, or hot liquids."
      : "Never suggest sharp blades, batteries, magnets, thin plastic bags, or unsupervised water hazards.";

  return [
    "You are a pediatric play specialist designing ONE calm, screen-free, safe parent-child play activity.",
    `Child age: ${ageMonths} months. Priority developmental domains: ${priorityDomains.join(", ")}.`,
    chokingRule,
    "Respond ONLY with valid raw JSON (no markdown fences) matching this shape:",
    '{"titleId":"","titleEn":"","domain":"gross_motor|fine_motor|language|social_emotional","durationMinutes":10,"materials":[""],"stepsId":["","",""],"stepsEn":["","",""],"safetyNoteId":"","safetyNoteEn":"","whyItMattersId":"","whyItMattersEn":""}',
  ].join(" ");
}

export async function generateAiActivity(
  childId: string,
  userId: string,
  input: GenerateAiPlayInput,
): Promise<AiGeneratedActivity> {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new AppError(
      "AI Activity Generator requires DEEPSEEK_API_KEY to be configured on the server.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const child = await assertChildOwner(childId, userId);
  const ageMonths = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));
  const ageRange = getAgeRangeForMonths(ageMonths);
  const priorityDomains = await computePriorityDomains(childId, ageRange);

  const system = buildSafetyPrompt(ageMonths, input.preferredDomain ? [input.preferredDomain, ...priorityDomains] : priorityDomains);
  const userPrompt = `Household items available: ${input.materials.join(", ")}. Create 1 simple 5-15 minute activity using these items.`;

  const res = await chatCompletion(
    [
      { role: "system", content: system },
      { role: "user", content: userPrompt },
    ],
    [],
  );

  const cleaned = res.content
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AppError("AI returned an invalid format. Please retry.", 502, "AI_INVALID_RESPONSE");
  }

  const validated = aiActivitySchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError("AI response failed validation. Please retry.", 502, "AI_INVALID_RESPONSE");
  }

  return validated.data;
}

export async function getTelegramPlaySuggestion(childId: string, userId: string): Promise<string> {
  const overview = await getPlayOverview(childId, userId);
  const pick = overview.recommended[0];
  if (!pick) {
    return "Belum ada kartu aktivitas bermain untuk usia anak saat ini.";
  }

  const lines = [
    `Ide Bermain Hari Ini (${overview.childAgeMonths} bln)`,
    `• ${pick.titleId} (${pick.durationMinutes} menit)`,
    `• Alat: ${pick.materialsId}`,
    "",
    ...pick.stepsId.map((step, i) => `${i + 1}. ${step}`),
    "",
    `Kenapa penting: ${pick.whyItMattersId}`,
  ];
  return lines.join("\n");
}
