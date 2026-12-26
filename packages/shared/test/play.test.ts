import { describe, expect, it } from "bun:test";
import {
  INTERACTIVE_STORIES,
  MEMORY_DECK_ITEMS,
  type PlayActivity,
  SOUND_GAME_ITEMS,
  aiSoundItemRequestInput,
  aiStoryRequestInput,
  buildWeeklyCalmSummary,
  customSoundItemInput,
  customStoryInput,
  selectRecommendedActivities,
} from "../src/play";

const sampleActivities: PlayActivity[] = [
  {
    id: "a1",
    code: "PL:6-9:GM-01",
    ageRange: "6-9",
    domain: "gross_motor",
    titleId: "Raih Bola",
    titleEn: "Reach the Ball",
    summaryId: "s",
    summaryEn: "s",
    stepsId: ["1"],
    stepsEn: ["1"],
    materialsId: "Bola",
    materialsEn: "Ball",
    whyItMattersId: "w",
    whyItMattersEn: "w",
    durationMinutes: 10,
    milestoneCodes: [],
    mode: "offline",
  },
  {
    id: "a2",
    code: "PL:6-9:LG-01",
    ageRange: "6-9",
    domain: "language",
    titleId: "Cilukba Kata",
    titleEn: "Peek-a-boo Words",
    summaryId: "s",
    summaryEn: "s",
    stepsId: ["1"],
    stepsEn: ["1"],
    materialsId: "Kain",
    materialsEn: "Cloth",
    whyItMattersId: "w",
    whyItMattersEn: "w",
    durationMinutes: 8,
    milestoneCodes: [],
    mode: "offline",
  },
  {
    id: "a3",
    code: "PL:6-9:FM-01",
    ageRange: "6-9",
    domain: "fine_motor",
    titleId: "Pindah Balok",
    titleEn: "Pass the Block",
    summaryId: "s",
    summaryEn: "s",
    stepsId: ["1"],
    stepsEn: ["1"],
    materialsId: "Balok",
    materialsEn: "Blocks",
    whyItMattersId: "w",
    whyItMattersEn: "w",
    durationMinutes: 10,
    milestoneCodes: [],
    mode: "offline",
  },
  {
    id: "a4",
    code: "PL:9-12:SE-01",
    ageRange: "9-12",
    domain: "social_emotional",
    titleId: "Dadai",
    titleEn: "Wave Bye",
    summaryId: "s",
    summaryEn: "s",
    stepsId: ["1"],
    stepsEn: ["1"],
    materialsId: "-",
    materialsEn: "-",
    whyItMattersId: "w",
    whyItMattersEn: "w",
    durationMinutes: 5,
    milestoneCodes: [],
    mode: "offline",
  },
];

describe("play helpers & catalogs", () => {
  it("prioritizes matching age range, priority domain, and retry reaction", () => {
    const picked = selectRecommendedActivities(sampleActivities, {
      ageRange: "6-9",
      priorityDomains: ["language", "fine_motor"],
      recentLogs: [{ activityId: "a3", reaction: "retry" }],
      limit: 3,
    });

    expect(picked).toHaveLength(3);
    expect(picked[0]?.id).toBe("a3"); // matching age + 2nd domain + retry boost (95)
    expect(picked[1]?.id).toBe("a2"); // matching age + top priority domain (80)
    expect(picked[2]?.id).toBe("a1"); // matching age + domain variety (50)
  });

  it("summarizes only the last 7 days of play sessions", () => {
    const now = new Date("2026-12-26T12:00:00Z");
    const summary = buildWeeklyCalmSummary(
      [
        { domain: "language", durationMinutes: 10, playedAt: "2026-12-25T10:00:00Z" },
        { domain: "language", durationMinutes: 15, playedAt: "2026-12-23T10:00:00Z" },
        { domain: "fine_motor", durationMinutes: 8, playedAt: "2026-12-22T10:00:00Z" },
        { domain: "gross_motor", durationMinutes: 20, playedAt: "2026-12-01T10:00:00Z" },
      ],
      now,
    );

    expect(summary.sessionsCount).toBe(3);
    expect(summary.totalMinutes).toBe(33);
    expect(summary.topDomains).toEqual(["language", "fine_motor"]);
    expect(summary.domainCounts.gross_motor).toBe(0);
  });

  it("provides bilingual mini-game and story catalogs", () => {
    expect(SOUND_GAME_ITEMS.length).toBeGreaterThanOrEqual(12);
    for (const sound of SOUND_GAME_ITEMS) {
      expect(sound.imageUrl).toContain(`/media/play/images/${sound.id}.jpg`);
      expect(sound.audioUrl).toContain(`/media/play/audio/${sound.id}.mp3`);
      expect(sound.funFactId.length).toBeGreaterThan(0);
      expect(sound.funFactEn.length).toBeGreaterThan(0);
    }
    expect(MEMORY_DECK_ITEMS.length).toBeGreaterThanOrEqual(6);
    expect(INTERACTIVE_STORIES.length).toBeGreaterThanOrEqual(4);
    for (const story of INTERACTIVE_STORIES) {
      expect(story.pages.length).toBe(5);
      expect(story.titleId.length).toBeGreaterThan(0);
      expect(story.titleEn.length).toBeGreaterThan(0);
    }
  });

  it("validates custom family bank and AI generator schemas", () => {
    const validSound = customSoundItemInput.safeParse({
      category: "animals",
      labelId: "Gajah",
      labelEn: "Elephant",
      soundCueId: "Trompet panjang: truut!",
      soundCueEn: "Long trumpet: toot!",
      funFactId: "Gajah memakai belalai untuk minum air.",
      funFactEn: "Elephants use their trunks to drink water.",
      imageUrl: "",
      audioUrl: null,
      iconKey: "bird",
    });
    expect(validSound.success).toBe(true);

    const invalidSound = customSoundItemInput.safeParse({
      category: "robots",
      labelId: "",
      labelEn: "Robot",
    });
    expect(invalidSound.success).toBe(false);

    const validStory = customStoryInput.safeParse({
      titleId: "Shafa Sikat Gigi",
      titleEn: "Shafa Brushes Teeth",
      summaryId: "Kebiasaan pagi yang menyenangkan.",
      summaryEn: "A joyful morning habit.",
      discussionId: "Tanya rasa pasta gigi favorit.",
      discussionEn: "Ask about favorite toothpaste flavor.",
      pages: [
        {
          textId: "Pagi hari Shafa bangun tersenyum.",
          textEn: "In the morning Shafa wakes up smiling.",
        },
        {
          textId: "Shafa memilih sikat gigi biru.",
          textEn: "Shafa picks the blue toothbrush.",
          choice: {
            promptId: "Mau sikat bagian mana dulu?",
            promptEn: "Which part to brush first?",
            options: [
              {
                id: "front",
                labelId: "Gigi depan",
                labelEn: "Front teeth",
                replyId: "Bersih berkilau!",
                replyEn: "Sparkling clean!",
              },
              {
                id: "back",
                labelId: "Gigi belakang",
                labelEn: "Back teeth",
                replyId: "Hebat sekali!",
                replyEn: "So awesome!",
              },
            ],
          },
        },
      ],
    });
    expect(validStory.success).toBe(true);

    const invalidStory = customStoryInput.safeParse({
      titleId: "Terlalu Pendek",
      titleEn: "Too Short",
      summaryId: "s",
      summaryEn: "s",
      discussionId: "d",
      discussionEn: "d",
      pages: [{ textId: "Satu halaman saja", textEn: "Only one page" }],
    });
    expect(invalidStory.success).toBe(false);

    expect(aiSoundItemRequestInput.safeParse({ name: "Gajah", category: "animals" }).success).toBe(
      true,
    );
    expect(
      aiStoryRequestInput.safeParse({ theme: "belajar sikat gigi", childName: "Shafa" }).success,
    ).toBe(true);
  });
});
