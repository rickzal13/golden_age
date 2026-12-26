import {
  type AiSoundItemRequestInput,
  type AiStoryRequestInput,
  type CustomSoundItem,
  type CustomSoundItemInput,
  type CustomStory,
  type CustomStoryInput,
  type FamilyPlayBank,
  type MilestoneDomain,
  type SoundCategory,
  type SoundGameItem,
  type StoryPage,
  customSoundItemInput,
  customStoryInput,
} from "@golden-age/shared";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { customSoundItems, customStories } from "../../lib/db/schema";
import { AppError, NotFoundError } from "../../lib/errors";
import { chatCompletion } from "../../lib/llm";
import {
  resolveFamilyOwnerIds,
  resolvePrimaryFamilyOwnerId,
} from "../family/family.service";

const CATEGORY_TONE: Record<SoundCategory, string> = {
  animals: "bg-amber-50 text-amber-700 border-amber-200",
  instruments: "bg-teal-50 text-teal-800 border-teal-200",
  vehicles: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const CATEGORY_FREQ: Record<SoundCategory, number> = {
  animals: 440,
  instruments: 523.25,
  vehicles: 329.63,
};

function mapSoundItem(row: typeof customSoundItems.$inferSelect): CustomSoundItem {
  const category = row.category as SoundCategory;
  return {
    id: row.id,
    category,
    labelId: row.labelId,
    labelEn: row.labelEn,
    soundCueId: row.soundCueId,
    soundCueEn: row.soundCueEn,
    funFactId: row.funFactId,
    funFactEn: row.funFactEn,
    imageUrl: row.imageUrl || null,
    audioUrl: row.audioUrl || null,
    frequencyHz: CATEGORY_FREQ[category] ?? 440,
    iconKey: row.iconKey as SoundGameItem["iconKey"],
    toneClass: CATEGORY_TONE[category] ?? CATEGORY_TONE.animals,
    isCustom: true,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapStory(row: typeof customStories.$inferSelect): CustomStory {
  return {
    id: row.id,
    ageLabelId: row.ageLabelId,
    ageLabelEn: row.ageLabelEn,
    domain: row.domain as MilestoneDomain,
    titleId: row.titleId,
    titleEn: row.titleEn,
    summaryId: row.summaryId,
    summaryEn: row.summaryEn,
    pages: Array.isArray(row.pages) ? (row.pages as StoryPage[]) : [],
    discussionId: row.discussionId,
    discussionEn: row.discussionEn,
    isCustom: true,
    createdAt: row.createdAt.toISOString(),
  };
}

function cleanJsonBlock(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

export async function getFamilyPlayBank(userId: string): Promise<FamilyPlayBank> {
  const db = getDb();
  const ownerIds = await resolveFamilyOwnerIds(userId);
  const [soundRows, storyRows] = await Promise.all([
    db
      .select()
      .from(customSoundItems)
      .where(inArray(customSoundItems.userId, ownerIds))
      .orderBy(desc(customSoundItems.createdAt)),
    db
      .select()
      .from(customStories)
      .where(inArray(customStories.userId, ownerIds))
      .orderBy(desc(customStories.createdAt)),
  ]);

  return {
    soundItems: soundRows.map(mapSoundItem),
    stories: storyRows.map(mapStory),
  };
}

export async function createCustomSoundItem(
  userId: string,
  input: CustomSoundItemInput,
): Promise<CustomSoundItem> {
  const ownerId = await resolvePrimaryFamilyOwnerId(userId);
  const [created] = await getDb()
    .insert(customSoundItems)
    .values({
      userId: ownerId,
      category: input.category,
      labelId: input.labelId,
      labelEn: input.labelEn,
      soundCueId: input.soundCueId,
      soundCueEn: input.soundCueEn,
      funFactId: input.funFactId,
      funFactEn: input.funFactEn,
      imageUrl: input.imageUrl || null,
      audioUrl: input.audioUrl || null,
      iconKey: input.iconKey,
    })
    .returning();

  if (!created) throw new Error("Failed to create custom sound item");
  return mapSoundItem(created);
}

export async function updateCustomSoundItem(
  userId: string,
  id: string,
  input: CustomSoundItemInput,
): Promise<CustomSoundItem> {
  const ownerIds = await resolveFamilyOwnerIds(userId);
  const [updated] = await getDb()
    .update(customSoundItems)
    .set({
      category: input.category,
      labelId: input.labelId,
      labelEn: input.labelEn,
      soundCueId: input.soundCueId,
      soundCueEn: input.soundCueEn,
      funFactId: input.funFactId,
      funFactEn: input.funFactEn,
      imageUrl: input.imageUrl || null,
      audioUrl: input.audioUrl || null,
      iconKey: input.iconKey,
      updatedAt: new Date(),
    })
    .where(and(eq(customSoundItems.id, id), inArray(customSoundItems.userId, ownerIds)))
    .returning();

  if (!updated) throw new NotFoundError("Custom sound item not found");
  return mapSoundItem(updated);
}

export async function deleteCustomSoundItem(userId: string, id: string): Promise<void> {
  const ownerIds = await resolveFamilyOwnerIds(userId);
  await getDb()
    .delete(customSoundItems)
    .where(and(eq(customSoundItems.id, id), inArray(customSoundItems.userId, ownerIds)));
}

export async function createCustomStory(
  userId: string,
  input: CustomStoryInput,
): Promise<CustomStory> {
  const ownerId = await resolvePrimaryFamilyOwnerId(userId);
  const [created] = await getDb()
    .insert(customStories)
    .values({
      userId: ownerId,
      ageLabelId: input.ageLabelId,
      ageLabelEn: input.ageLabelEn,
      domain: input.domain,
      titleId: input.titleId,
      titleEn: input.titleEn,
      summaryId: input.summaryId,
      summaryEn: input.summaryEn,
      pages: input.pages,
      discussionId: input.discussionId,
      discussionEn: input.discussionEn,
    })
    .returning();

  if (!created) throw new Error("Failed to create custom story");
  return mapStory(created);
}

export async function updateCustomStory(
  userId: string,
  id: string,
  input: CustomStoryInput,
): Promise<CustomStory> {
  const ownerIds = await resolveFamilyOwnerIds(userId);
  const [updated] = await getDb()
    .update(customStories)
    .set({
      ageLabelId: input.ageLabelId,
      ageLabelEn: input.ageLabelEn,
      domain: input.domain,
      titleId: input.titleId,
      titleEn: input.titleEn,
      summaryId: input.summaryId,
      summaryEn: input.summaryEn,
      pages: input.pages,
      discussionId: input.discussionId,
      discussionEn: input.discussionEn,
      updatedAt: new Date(),
    })
    .where(and(eq(customStories.id, id), inArray(customStories.userId, ownerIds)))
    .returning();

  if (!updated) throw new NotFoundError("Custom story not found");
  return mapStory(updated);
}

export async function deleteCustomStory(userId: string, id: string): Promise<void> {
  const ownerIds = await resolveFamilyOwnerIds(userId);
  await getDb()
    .delete(customStories)
    .where(and(eq(customStories.id, id), inArray(customStories.userId, ownerIds)));
}

export async function generateAiSoundItem(
  input: AiSoundItemRequestInput,
): Promise<CustomSoundItemInput> {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new AppError(
      "AI generator requires DEEPSEEK_API_KEY on the server.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const system = [
    "You create ONE gentle, toddler-friendly bilingual (Indonesian & English) Sound Quiz card for ages 2-5.",
    "Respond ONLY with raw JSON (no markdown) matching:",
    '{"category":"animals|instruments|vehicles","labelId":"","labelEn":"","soundCueId":"","soundCueEn":"","funFactId":"","funFactEn":"","iconKey":"cat|dog|bird|fish|music|drum|bell|radio|car|bus|train|plane"}',
  ].join(" ");

  const res = await chatCompletion(
    [
      { role: "system", content: system },
      {
        role: "user",
        content: `Item name: ${input.name}. Category: ${input.category}. Make the sound cue playful and the fun fact warm and 1 short sentence.`,
      },
    ],
    [],
  );

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanJsonBlock(res.content));
  } catch {
    throw new AppError("AI returned invalid JSON.", 502, "AI_INVALID_RESPONSE");
  }

  const result = customSoundItemInput.safeParse(parsed);
  if (!result.success) {
    throw new AppError("AI sound item failed validation.", 502, "AI_INVALID_RESPONSE");
  }
  return result.data;
}

export async function generateAiStory(input: AiStoryRequestInput): Promise<CustomStoryInput> {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new AppError(
      "AI generator requires DEEPSEEK_API_KEY on the server.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const system = [
    "You are a gentle children's storybook author writing ONE calm 5-page bilingual (Indonesian & English) interactive bedtime/learning story for ages 2-5.",
    "Tone: soothing, positive, zero scary conflict, zero violence.",
    "Include ONE simple 2-option interactive choice on page 2.",
    "Use only iconKey values from: sun, cloud, leaf, heart, star, moon, bird, apple.",
    "Use only toneClass values from: bg-teal-50 text-teal-700, bg-amber-50 text-amber-600, bg-emerald-50 text-emerald-700, bg-rose-50 text-rose-600, bg-surface-warm text-teal-700.",
    "Respond ONLY with raw JSON (no markdown) matching:",
    '{"ageLabelId":"2–5 Tahun","ageLabelEn":"2–5 Years","domain":"language|social_emotional|fine_motor|gross_motor","titleId":"","titleEn":"","summaryId":"","summaryEn":"","pages":[{"textId":"","textEn":"","toneClass":"bg-teal-50 text-teal-700","iconKey":"sun"},{"textId":"","textEn":"","toneClass":"bg-amber-50 text-amber-600","iconKey":"heart","choice":{"promptId":"","promptEn":"","options":[{"id":"opt1","labelId":"","labelEn":"","replyId":"","replyEn":""},{"id":"opt2","labelId":"","labelEn":"","replyId":"","replyEn":""}]}},{"textId":"","textEn":"","toneClass":"bg-emerald-50 text-emerald-700","iconKey":"leaf"},{"textId":"","textEn":"","toneClass":"bg-surface-warm text-teal-700","iconKey":"cloud"},{"textId":"","textEn":"","toneClass":"bg-teal-50 text-teal-700","iconKey":"moon"}],"discussionId":"","discussionEn":""}',
  ].join(" ");

  const promptParts = [`Theme: ${input.theme}.`];
  if (input.childName) promptParts.push(`Main character name: ${input.childName}.`);
  if (input.moralMessage) promptParts.push(`Gentle message: ${input.moralMessage}.`);
  if (input.domain) promptParts.push(`Target domain: ${input.domain}.`);

  const res = await chatCompletion(
    [
      { role: "system", content: system },
      { role: "user", content: promptParts.join(" ") },
    ],
    [],
  );

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanJsonBlock(res.content));
  } catch {
    throw new AppError("AI returned invalid JSON.", 502, "AI_INVALID_RESPONSE");
  }

  const result = customStoryInput.safeParse(parsed);
  if (!result.success) {
    throw new AppError("AI story failed validation.", 502, "AI_INVALID_RESPONSE");
  }
  return result.data;
}
