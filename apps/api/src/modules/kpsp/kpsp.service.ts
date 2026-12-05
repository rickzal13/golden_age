import {
  KPSP_AGES,
  type KpspAge,
  type KpspInterpretation,
  type KpspOverview,
  type KpspQuestion,
  type KpspQuestionGroup,
  type KpspScreeningRecord,
  type MilestoneDomain,
  type SubmitKpspInput,
  calculateKpspResult,
  evaluateMilestoneRedFlags,
  getRecommendedKpspAge,
  getStimulationTipsForAge,
} from "@golden-age/shared";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { kpspQuestions, kpspScreenings } from "../../lib/db/schema";
import { NotFoundError, ValidationError } from "../../lib/errors";
import { getChild } from "../children/children.service";
import { getMilestonesOverview } from "../milestones/milestones.service";

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function getKpspOverview(childId: string, parentId: string): Promise<KpspOverview> {
  const milestonesOverview = await getMilestonesOverview(childId, parentId);
  const { childAgeMonths } = milestonesOverview;
  const recommendedKpspAge = getRecommendedKpspAge(childAgeMonths);

  const db = getDb();

  const [questionRows, screeningRows] = await Promise.all([
    db
      .select()
      .from(kpspQuestions)
      .orderBy(asc(kpspQuestions.ageMonths), asc(kpspQuestions.questionNumber)),
    db
      .select()
      .from(kpspScreenings)
      .where(eq(kpspScreenings.childId, childId))
      .orderBy(desc(kpspScreenings.screeningDate), desc(kpspScreenings.createdAt)),
  ]);

  const questionGroups: KpspQuestionGroup[] = KPSP_AGES.map((age) => {
    const questions: KpspQuestion[] = questionRows
      .filter((q) => q.ageMonths === age)
      .map((q) => ({
        id: q.id,
        ageMonths: q.ageMonths as KpspAge,
        questionNumber: q.questionNumber,
        domain: q.domain as MilestoneDomain,
        questionText: q.questionText,
        instructionText: q.instructionText,
      }));

    return {
      ageMonths: age,
      label: `${age} Bulan`,
      questions,
    };
  }).filter((group) => group.questions.length > 0);

  const screenings: KpspScreeningRecord[] = screeningRows.map((s) => ({
    id: s.id,
    ageMonths: s.ageMonths as KpspAge,
    screeningDate: s.screeningDate,
    answers: s.answers,
    yesCount: s.yesCount,
    totalQuestions: s.totalQuestions,
    interpretation: s.interpretation as KpspInterpretation,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
  }));

  const allMilestones = milestonesOverview.ageGroups.flatMap((group) => group.milestones);
  const redFlags = evaluateMilestoneRedFlags(childAgeMonths, allMilestones);
  const stimulationTips = getStimulationTipsForAge(childAgeMonths);

  return {
    childAgeMonths,
    recommendedKpspAge,
    questionGroups,
    screenings,
    latestScreening: screenings[0] ?? null,
    redFlags,
    stimulationTips,
  };
}

export async function submitKpspScreening(
  childId: string,
  parentId: string,
  input: SubmitKpspInput,
): Promise<KpspOverview> {
  const child = await getChild(childId, parentId);
  const today = todayJakarta();

  if (input.screeningDate < child.dateOfBirth || input.screeningDate > today) {
    throw new ValidationError("Tanggal skrining harus antara tanggal lahir dan hari ini");
  }

  const db = getDb();
  const questions = await db
    .select()
    .from(kpspQuestions)
    .where(eq(kpspQuestions.ageMonths, input.ageMonths))
    .orderBy(asc(kpspQuestions.questionNumber));

  if (questions.length === 0) {
    throw new NotFoundError("KPSP questionnaire not found for selected age");
  }

  if (input.answers.length !== questions.length) {
    throw new ValidationError(
      `Jumlah jawaban harus sesuai dengan ${questions.length} pertanyaan KPSP usia ${input.ageMonths} bulan`,
    );
  }

  const { yesCount, totalQuestions, interpretation } = calculateKpspResult(input.answers);

  await db.insert(kpspScreenings).values({
    childId,
    ageMonths: input.ageMonths,
    screeningDate: input.screeningDate,
    answers: input.answers,
    yesCount,
    totalQuestions,
    interpretation,
    notes: input.notes ?? null,
    createdBy: parentId,
  });

  return getKpspOverview(childId, parentId);
}

export async function deleteKpspScreening(
  childId: string,
  screeningId: string,
  parentId: string,
): Promise<KpspOverview> {
  await getChild(childId, parentId);

  const [deleted] = await getDb()
    .delete(kpspScreenings)
    .where(and(eq(kpspScreenings.id, screeningId), eq(kpspScreenings.childId, childId)))
    .returning();

  if (!deleted) {
    throw new NotFoundError("KPSP screening record not found");
  }

  return getKpspOverview(childId, parentId);
}
