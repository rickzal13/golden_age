import {
  type CompleteStimulationSessionInput,
  type DailyStimulationSummary,
  STIMULATION_CATALOG,
  STIMULATION_CHECKIN_QUESTIONS,
  STIMULATION_SKILL_META,
  type StimulationCheckinQuestion,
  type StimulationCheckinRecord,
  type StimulationCheckinResponseItem,
  type StimulationMission,
  type StimulationOverview,
  type StimulationSkill,
  type SubmitStimulationCheckinInput,
  calculateAgeMonths,
  getAgeRangeForMonths,
  stimulationSkills,
} from "@golden-age/shared";
import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { getDb } from "../../lib/db";
import {
  childPlayPreferences,
  children,
  playLogs,
  stimulationCheckins,
  telegramBindings,
} from "../../lib/db/schema";
import { sendTelegramMessage } from "../../lib/telegram";
import { getChild } from "../children/children.service";

const DAILY_TARGET_COUNT = 3;

export function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function dateKeyJakarta(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function getQuestionsForAge(ageMonths: number): StimulationCheckinQuestion[] {
  return STIMULATION_CHECKIN_QUESTIONS.filter(
    (q) => ageMonths >= q.minMonths && ageMonths <= q.maxMonths,
  );
}

export function defaultPrioritySkillsForAge(ageMonths: number): StimulationSkill[] {
  if (ageMonths < 12) {
    return ["serve_return", "co_regulation", "sensory"];
  }
  if (ageMonths < 18) {
    return ["patience", "co_regulation", "focus"];
  }
  return ["patience", "focus", "emotion_regulation"];
}

export function calculatePrioritySkills(
  responses: StimulationCheckinResponseItem[],
  ageMonths: number,
): {
  prioritySkills: StimulationSkill[];
  hasBiologicalFlag: boolean;
  hasOverstimulationFlag: boolean;
} {
  const scores = new Map<StimulationSkill, number>();
  let hasBiologicalFlag = false;
  let hasOverstimulationFlag = false;

  for (const item of responses) {
    const q = STIMULATION_CHECKIN_QUESTIONS.find((def) => def.code === item.questionCode);
    if (!q) continue;

    if (q.kind === "biological" && item.score >= 1) {
      hasBiologicalFlag = true;
    }
    if (q.kind === "overstimulation" && item.score >= 1) {
      hasOverstimulationFlag = true;
    }
    if (q.skill && item.score > 0) {
      scores.set(q.skill, (scores.get(q.skill) ?? 0) + item.score);
    }
  }

  const ranked = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([skill]) => skill)
    .slice(0, 3);

  const prioritySkills =
    ranked.length > 0 ? ranked : defaultPrioritySkillsForAge(ageMonths);

  return { prioritySkills, hasBiologicalFlag, hasOverstimulationFlag };
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function selectDailyMissions(
  childId: string,
  ageMonths: number,
  prioritySkills: StimulationSkill[],
  dateStr: string,
  count = DAILY_TARGET_COUNT,
): StimulationMission[] {
  const eligible = STIMULATION_CATALOG.filter(
    (m) => ageMonths >= m.minMonths && ageMonths <= m.maxMonths,
  );
  // Strictly keep age-appropriate activities; only if fewer than `count` exist,
  // fill using the closest-in-age entries instead of random older-child games.
  const pool =
    eligible.length >= count
      ? eligible
      : [...STIMULATION_CATALOG].sort((a, b) => {
          const da = ageMonths < a.minMonths ? a.minMonths - ageMonths : Math.max(0, ageMonths - a.maxMonths);
          const db = ageMonths < b.minMonths ? b.minMonths - ageMonths : Math.max(0, ageMonths - b.maxMonths);
          return da - db;
        }).slice(0, Math.max(count, eligible.length));

  const picked: StimulationMission[] = [];
  const usedCodes = new Set<string>();

  // First try to pick 1 mission per priority skill
  for (const skill of prioritySkills) {
    if (picked.length >= count) break;
    const matches = pool
      .filter((m) => !usedCodes.has(m.code) && (m.primarySkill === skill || m.skillTags.includes(skill)))
      .sort((a, b) => {
        const ha = stableHash(`${childId}:${dateStr}:${skill}:${a.code}`);
        const hb = stableHash(`${childId}:${dateStr}:${skill}:${b.code}`);
        return ha - hb;
      });
    if (matches[0]) {
      picked.push(matches[0]);
      usedCodes.add(matches[0].code);
    }
  }

  // Fill remaining slots deterministically
  const remaining = pool
    .filter((m) => !usedCodes.has(m.code))
    .sort((a, b) => {
      const ha = stableHash(`${childId}:${dateStr}:fill:${a.code}`);
      const hb = stableHash(`${childId}:${dateStr}:fill:${b.code}`);
      return ha - hb;
    });

  for (const mission of remaining) {
    if (picked.length >= count) break;
    picked.push(mission);
    usedCodes.add(mission.code);
  }

  return picked;
}

export function buildStimulationSummary(
  logs: Array<{
    missionCode: string | null;
    skillTag: string | null;
    patienceRating: number | null;
    durationMinutes: number;
    playedAt: Date;
  }>,
  todayDate: string,
): DailyStimulationSummary {
  const skillCountsLast7Days = Object.fromEntries(
    stimulationSkills.map((s) => [s, 0]),
  ) as Record<StimulationSkill, number>;

  const todayCompletedSet = new Set<string>();
  const activeDates = new Set<string>();
  let totalMinutesLast7Days = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  const sevenDaysAgo = shiftDate(todayDate, -6);

  for (const log of logs) {
    const logDate = dateKeyJakarta(log.playedAt);
    activeDates.add(logDate);

    if (logDate === todayDate && log.missionCode) {
      todayCompletedSet.add(log.missionCode);
    }

    if (logDate >= sevenDaysAgo && logDate <= todayDate) {
      totalMinutesLast7Days += log.durationMinutes;
      if (log.skillTag && stimulationSkills.includes(log.skillTag as StimulationSkill)) {
        skillCountsLast7Days[log.skillTag as StimulationSkill] += 1;
      }
      if (typeof log.patienceRating === "number" && log.patienceRating >= 1 && log.patienceRating <= 3) {
        ratingSum += log.patienceRating;
        ratingCount += 1;
      }
    }
  }

  let streakDays = 0;
  let cursor = activeDates.has(todayDate) ? todayDate : shiftDate(todayDate, -1);
  while (activeDates.has(cursor)) {
    streakDays += 1;
    cursor = shiftDate(cursor, -1);
  }

  const sessionsLast7Days = logs.filter((log) => {
    const d = dateKeyJakarta(log.playedAt);
    return d >= sevenDaysAgo && d <= todayDate;
  }).length;

  return {
    todayCompletedCodes: [...todayCompletedSet],
    todayCompletedCount: todayCompletedSet.size,
    dailyTargetCount: DAILY_TARGET_COUNT,
    sessionsLast7Days,
    totalMinutesLast7Days,
    streakDays,
    averagePatienceRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : null,
    skillCountsLast7Days,
  };
}

export async function getStimulationOverview(
  childId: string,
  parentId: string,
): Promise<StimulationOverview> {
  const child = await getChild(childId, parentId);
  const ageMonths = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));
  const ageRange = getAgeRangeForMonths(ageMonths);
  const todayDate = todayJakarta();

  const db = getDb();

  const [latestCheckinRow] = await db
    .select()
    .from(stimulationCheckins)
    .where(eq(stimulationCheckins.childId, childId))
    .orderBy(desc(stimulationCheckins.checkedAt), desc(stimulationCheckins.createdAt))
    .limit(1);

  const latestCheckin: StimulationCheckinRecord | null = latestCheckinRow
    ? {
        id: latestCheckinRow.id,
        childId: latestCheckinRow.childId,
        responses: latestCheckinRow.responses,
        prioritySkills: (latestCheckinRow.prioritySkills ?? []) as StimulationSkill[],
        hasBiologicalFlag: latestCheckinRow.hasBiologicalFlag,
        hasOverstimulationFlag: latestCheckinRow.hasOverstimulationFlag,
        notes: latestCheckinRow.notes,
        checkedAt: latestCheckinRow.checkedAt,
        createdAt: latestCheckinRow.createdAt.toISOString(),
      }
    : null;

  const prioritySkills =
    latestCheckin && latestCheckin.prioritySkills.length > 0
      ? latestCheckin.prioritySkills
      : defaultPrioritySkillsForAge(ageMonths);

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 31);

  const recentLogs = await db
    .select({
      missionCode: playLogs.missionCode,
      skillTag: playLogs.skillTag,
      patienceRating: playLogs.patienceRating,
      durationMinutes: playLogs.durationMinutes,
      playedAt: playLogs.playedAt,
    })
    .from(playLogs)
    .where(and(eq(playLogs.childId, childId), gte(playLogs.playedAt, since)))
    .orderBy(desc(playLogs.playedAt));

  return {
    childAgeMonths: ageMonths,
    ageRange,
    todayDate,
    prioritySkills,
    hasBiologicalFlag: latestCheckin?.hasBiologicalFlag ?? false,
    hasOverstimulationFlag: latestCheckin?.hasOverstimulationFlag ?? false,
    latestCheckin,
    availableQuestions: getQuestionsForAge(ageMonths),
    dailyMissions: selectDailyMissions(childId, ageMonths, prioritySkills, todayDate),
    summary: buildStimulationSummary(recentLogs, todayDate),
  };
}

export async function submitStimulationCheckin(
  childId: string,
  parentId: string,
  input: SubmitStimulationCheckinInput,
): Promise<StimulationOverview> {
  const child = await getChild(childId, parentId);
  const ageMonths = Math.max(0, Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))));
  const { prioritySkills, hasBiologicalFlag, hasOverstimulationFlag } = calculatePrioritySkills(
    input.responses,
    ageMonths,
  );

  const db = getDb();
  await db.insert(stimulationCheckins).values({
    childId,
    parentId,
    responses: input.responses,
    prioritySkills,
    hasBiologicalFlag,
    hasOverstimulationFlag,
    notes: input.notes?.trim() || null,
    checkedAt: input.checkedAt ?? todayJakarta(),
  });

  return getStimulationOverview(childId, parentId);
}

export async function completeStimulationSession(
  childId: string,
  parentId: string,
  input: CompleteStimulationSessionInput,
): Promise<StimulationOverview> {
  await getChild(childId, parentId);
  const reaction =
    input.patienceRating === 3 ? "loved" : input.patienceRating === 2 ? "tried" : "retry";

  const db = getDb();
  await db.insert(playLogs).values({
    childId,
    customTitle: input.title,
    domain: input.domain,
    skillTag: input.skillTag,
    patienceRating: input.patienceRating,
    missionCode: input.missionCode,
    reaction,
    notes: input.notes?.trim() || null,
    durationMinutes: input.durationMinutes,
    playedAt: new Date(),
    createdBy: parentId,
  });

  return getStimulationOverview(childId, parentId);
}

export async function runStimulationTelegramReminders(): Promise<{
  checked: number;
  sent: number;
}> {
  const db = getDb();
  const todayDate = todayJakarta();

  const rows = await db
    .select({
      childId: children.id,
      childName: children.name,
      dateOfBirth: children.dateOfBirth,
      parentId: children.parentId,
      chatId: telegramBindings.chatId,
    })
    .from(childPlayPreferences)
    .innerJoin(children, eq(children.id, childPlayPreferences.childId))
    .innerJoin(telegramBindings, eq(telegramBindings.userId, children.parentId))
    .where(and(eq(childPlayPreferences.dailyTelegramPlay, true), isNull(children.deletedAt)));

  let sent = 0;

  for (const row of rows) {
    const overview = await getStimulationOverview(row.childId, row.parentId);
    if (overview.summary.todayCompletedCount >= overview.summary.dailyTargetCount) continue;

    const nextMission = overview.dailyMissions.find(
      (m) => !overview.summary.todayCompletedCodes.includes(m.code),
    );
    if (!nextMission) continue;

    const skillLabel = STIMULATION_SKILL_META[nextMission.primarySkill].labelId;
    const text = [
      `🌱 *Pengingat Stimulasi Harian — ${row.childName}*`,
      `Fokus hari ini: *${skillLabel}*`,
      ``,
      `*${nextMission.titleId}* (${nextMission.durationMinutes} mnt)`,
      `${nextMission.summaryId}`,
      ``,
      `💬 _Tips tenang bersama:_ ${nextMission.coRegulationScriptId}`,
      `Progres hari ini: ${overview.summary.todayCompletedCount}/${overview.summary.dailyTargetCount} (${todayDate})`,
    ].join("\n");

    const ok = await sendTelegramMessage(row.chatId, text);
    if (ok) sent += 1;
  }

  return { checked: rows.length, sent };
}
