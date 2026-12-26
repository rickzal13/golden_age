import { z } from "zod";
import { type AgeRangeKey, type MilestoneDomain, milestoneDomains } from "./milestones";

export const playReactions = ["tried", "loved", "retry"] as const;
export type PlayReaction = (typeof playReactions)[number];

export const playModes = ["offline", "interactive"] as const;
export type PlayMode = (typeof playModes)[number];

export const PLAY_REACTION_LABELS: Record<PlayReaction, { id: string; en: string }> = {
  tried: { id: "Sudah Dicoba", en: "Tried" },
  loved: { id: "Anak Suka", en: "Loved it" },
  retry: { id: "Perlu Diulang", en: "Try again" },
};

export interface PlayActivity {
  id: string;
  code: string;
  ageRange: AgeRangeKey;
  domain: MilestoneDomain;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  stepsId: string[];
  stepsEn: string[];
  materialsId: string;
  materialsEn: string;
  whyItMattersId: string;
  whyItMattersEn: string;
  durationMinutes: number;
  milestoneCodes: string[];
  mode: PlayMode;
}

export interface PlayLogItem {
  id: string;
  activityId: string | null;
  customTitle: string;
  domain: MilestoneDomain;
  reaction: PlayReaction;
  notes: string | null;
  durationMinutes: number;
  playedAt: string;
  createdAt: string;
}

export interface WeeklyPlaySummary {
  sessionsCount: number;
  totalMinutes: number;
  domainCounts: Record<MilestoneDomain, number>;
  topDomains: MilestoneDomain[];
}

export interface ChildPlayPreferences {
  dailyTelegramPlay: boolean;
  screenTimeLimitMinutes: number;
}

export interface PlayOverview {
  childAgeMonths: number;
  ageRange: AgeRangeKey;
  isUnderTwo: boolean;
  recommended: PlayActivity[];
  catalog: PlayActivity[];
  priorityDomains: MilestoneDomain[];
  recentLogs: PlayLogItem[];
  weeklySummary: WeeklyPlaySummary;
  preferences: ChildPlayPreferences;
}

export interface AiGeneratedActivity {
  titleId: string;
  titleEn: string;
  domain: MilestoneDomain;
  durationMinutes: number;
  materials: string[];
  stepsId: string[];
  stepsEn: string[];
  safetyNoteId: string;
  safetyNoteEn: string;
  whyItMattersId: string;
  whyItMattersEn: string;
}

export const createPlayLogInput = z
  .object({
    activityId: z.string().uuid().nullable().optional(),
    customTitle: z.string().trim().min(1).max(200),
    domain: z.enum(milestoneDomains),
    reaction: z.enum(playReactions),
    notes: z.string().trim().max(500).nullable().optional(),
    durationMinutes: z.number().int().min(1).max(180).default(10),
  })
  .strict();

export type CreatePlayLogInput = z.infer<typeof createPlayLogInput>;

export const updatePlayPreferencesInput = z
  .object({
    dailyTelegramPlay: z.boolean().optional(),
    screenTimeLimitMinutes: z.number().int().min(5).max(30).optional(),
  })
  .strict();

export type UpdatePlayPreferencesInput = z.infer<typeof updatePlayPreferencesInput>;

export const generateAiPlayInput = z
  .object({
    materials: z.array(z.string().trim().min(1).max(60)).min(1).max(8),
    preferredDomain: z.enum(milestoneDomains).optional(),
  })
  .strict();

export type GenerateAiPlayInput = z.infer<typeof generateAiPlayInput>;

/** Picks up to `limit` calm daily activities prioritized by age range, priority domains, and prior reactions. */
export function selectRecommendedActivities(
  activities: PlayActivity[],
  context: {
    ageRange: AgeRangeKey;
    priorityDomains: MilestoneDomain[];
    recentLogs: Array<Pick<PlayLogItem, "activityId" | "reaction">>;
    limit?: number;
  },
): PlayActivity[] {
  const limit = context.limit ?? 3;
  const lastReaction = new Map<string, PlayReaction>();
  for (const log of context.recentLogs) {
    if (log.activityId && !lastReaction.has(log.activityId)) {
      lastReaction.set(log.activityId, log.reaction);
    }
  }

  const scored = activities.map((activity, idx) => {
    let score = 0;
    if (activity.ageRange === context.ageRange) score += 50;
    const domainPriorityIdx = context.priorityDomains.indexOf(activity.domain);
    if (domainPriorityIdx === 0) score += 30;
    else if (domainPriorityIdx === 1) score += 20;
    else if (domainPriorityIdx >= 2) score += 10;

    const prev = lastReaction.get(activity.id);
    if (prev === "retry") score += 25;
    else if (prev === "loved") score += 10;
    else if (prev === "tried") score -= 12;

    // Slight deterministic rotation tie-breaker
    score += (activities.length - idx) * 0.01;

    return { activity, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const picked: PlayActivity[] = [];
  const usedDomains = new Set<MilestoneDomain>();

  // Prefer domain variety first
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!usedDomains.has(item.activity.domain)) {
      picked.push(item.activity);
      usedDomains.add(item.activity.domain);
    }
  }

  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!picked.some((p) => p.id === item.activity.id)) {
      picked.push(item.activity);
    }
  }

  return picked;
}

/** Aggregates calm weekly play metrics (no streak shaming). */
export function buildWeeklyCalmSummary(
  logs: Array<Pick<PlayLogItem, "domain" | "durationMinutes" | "playedAt">>,
  now: Date = new Date(),
): WeeklyPlaySummary {
  const cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const domainCounts: Record<MilestoneDomain, number> = {
    gross_motor: 0,
    fine_motor: 0,
    language: 0,
    social_emotional: 0,
  };

  let sessionsCount = 0;
  let totalMinutes = 0;

  for (const log of logs) {
    const t = new Date(log.playedAt).getTime();
    if (Number.isNaN(t) || t < cutoffMs) continue;
    sessionsCount += 1;
    totalMinutes += log.durationMinutes || 0;
    domainCounts[log.domain] = (domainCounts[log.domain] ?? 0) + 1;
  }

  const topDomains = [...milestoneDomains]
    .filter((d) => domainCounts[d] > 0)
    .sort((a, b) => domainCounts[b] - domainCounts[a])
    .slice(0, 2);

  return {
    sessionsCount,
    totalMinutes,
    domainCounts,
    topDomains,
  };
}

// ── Curated Bilingual Mini-Game Catalogs (Low-Stimulation, Ages 2–5) ──

export type SoundCategory = "animals" | "instruments" | "vehicles";

export interface SoundGameItem {
  id: string;
  category: SoundCategory;
  labelId: string;
  labelEn: string;
  soundCueId: string;
  soundCueEn: string;
  funFactId: string;
  funFactEn: string;
  imageUrl: string;
  audioUrl: string;
  frequencyHz: number;
  iconKey:
    | "cat"
    | "dog"
    | "bird"
    | "fish"
    | "music"
    | "drum"
    | "bell"
    | "radio"
    | "car"
    | "bus"
    | "train"
    | "plane";
  toneClass: string;
}

export const SOUND_GAME_ITEMS: SoundGameItem[] = [
  {
    id: "cat",
    category: "animals",
    labelId: "Kucing",
    labelEn: "Cat",
    soundCueId: "Meong… meong…",
    soundCueEn: "Meow… meow…",
    funFactId: "Kucing suka mendengkur pelan saat merasa hangat dan aman.",
    funFactEn: "Cats purr softly when they feel cozy and safe.",
    imageUrl: "/media/play/images/cat.jpg",
    audioUrl: "/media/play/audio/cat.mp3",
    frequencyHz: 523.25,
    iconKey: "cat",
    toneClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "dog",
    category: "animals",
    labelId: "Anjing",
    labelEn: "Dog",
    soundCueId: "Guk… guk…",
    soundCueEn: "Woof… woof…",
    funFactId: "Anjing menggoyangkan ekornya untuk menyapa teman yang disayang.",
    funFactEn: "Dogs wag their tails to greet friends they love.",
    imageUrl: "/media/play/images/dog.jpg",
    audioUrl: "/media/play/audio/dog.mp3",
    frequencyHz: 349.23,
    iconKey: "dog",
    toneClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    id: "bird",
    category: "animals",
    labelId: "Burung",
    labelEn: "Bird",
    soundCueId: "Cuit… cuit…",
    soundCueEn: "Tweet… tweet…",
    funFactId: "Banyak burung bernyanyi ceria di pagi hari saat matahari terbit.",
    funFactEn: "Many birds sing cheerful songs as the morning sun rises.",
    imageUrl: "/media/play/images/bird.jpg",
    audioUrl: "/media/play/audio/bird.mp3",
    frequencyHz: 659.25,
    iconKey: "bird",
    toneClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "fish",
    category: "animals",
    labelId: "Ikan",
    labelEn: "Fish",
    soundCueId: "Blub… blub… di air",
    soundCueEn: "Blub… blub… in water",
    funFactId: "Ikan bernapas di dalam air dan berenang dengan siripnya yang lembut.",
    funFactEn: "Fish breathe underwater and glide smoothly using their fins.",
    imageUrl: "/media/play/images/fish.jpg",
    audioUrl: "/media/play/audio/fish.mp3",
    frequencyHz: 293.66,
    iconKey: "fish",
    toneClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  {
    id: "piano",
    category: "instruments",
    labelId: "Piano",
    labelEn: "Piano",
    soundCueId: "Ting… tong… lembut",
    soundCueEn: "Soft piano notes",
    funFactId: "Piano punya banyak tuts hitam dan putih yang menghasilkan nada indah.",
    funFactEn: "A piano has black and white keys that make gentle melodies.",
    imageUrl: "/media/play/images/piano.jpg",
    audioUrl: "/media/play/audio/piano.mp3",
    frequencyHz: 440,
    iconKey: "music",
    toneClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    id: "drum",
    category: "instruments",
    labelId: "Drum",
    labelEn: "Drum",
    soundCueId: "Dung… dung… pelan",
    soundCueEn: "Boom… boom… softly",
    funFactId: "Drum membantu menjaga irama lagu seperti detak jantung musik.",
    funFactEn: "Drums keep the steady rhythm, like the heartbeat of a song.",
    imageUrl: "/media/play/images/drum.jpg",
    audioUrl: "/media/play/audio/drum.mp3",
    frequencyHz: 196,
    iconKey: "drum",
    toneClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "bell",
    category: "instruments",
    labelId: "Lonceng",
    labelEn: "Bell",
    soundCueId: "Kring… kring…",
    soundCueEn: "Ding… ding…",
    funFactId: "Suara lonceng bergetar lembut di udara saat kita menggoyangkannya.",
    funFactEn: "A bell rings brightly when it gently sways and vibrates.",
    imageUrl: "/media/play/images/bell.jpg",
    audioUrl: "/media/play/audio/bell.mp3",
    frequencyHz: 783.99,
    iconKey: "bell",
    toneClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    id: "melody",
    category: "instruments",
    labelId: "Musik Box",
    labelEn: "Music Box",
    soundCueId: "Lagu pengantar tidur",
    soundCueEn: "Gentle lullaby",
    funFactId: "Musik box memainkan nada lembut yang sering membantu anak rileks sebelum tidur.",
    funFactEn: "Music boxes play calm chimes that help little ones relax before sleep.",
    imageUrl: "/media/play/images/melody.jpg",
    audioUrl: "/media/play/audio/melody.mp3",
    frequencyHz: 587.33,
    iconKey: "radio",
    toneClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "car",
    category: "vehicles",
    labelId: "Mobil",
    labelEn: "Car",
    soundCueId: "Tin… tin… di jalan",
    soundCueEn: "Beep… beep… on the road",
    funFactId: "Mobil berjalan di atas empat roda dan punya sabuk pengaman supaya kita aman.",
    funFactEn: "Cars roll on four wheels and have seatbelts to keep us safe.",
    imageUrl: "/media/play/images/car.jpg",
    audioUrl: "/media/play/audio/car.mp3",
    frequencyHz: 392,
    iconKey: "car",
    toneClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    id: "bus",
    category: "vehicles",
    labelId: "Bus",
    labelEn: "Bus",
    soundCueId: "Brum… bus kota besar",
    soundCueEn: "Vroom… big city bus",
    funFactId: "Bus cukup besar untuk membawa banyak orang bepergian bersama.",
    funFactEn: "Buses are big enough to carry many people together on a trip.",
    imageUrl: "/media/play/images/bus.jpg",
    audioUrl: "/media/play/audio/bus.mp3",
    frequencyHz: 261.63,
    iconKey: "bus",
    toneClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "train",
    category: "vehicles",
    labelId: "Kereta",
    labelEn: "Train",
    soundCueId: "Tut… tut… gujes-gujes",
    soundCueEn: "Choo… choo… along the track",
    funFactId: "Kereta berjalan berbaris rapi di atas rel baja yang panjang.",
    funFactEn: "Trains glide in a long tidy line along steel tracks.",
    imageUrl: "/media/play/images/train.jpg",
    audioUrl: "/media/play/audio/train.mp3",
    frequencyHz: 329.63,
    iconKey: "train",
    toneClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    id: "plane",
    category: "vehicles",
    labelId: "Pesawat",
    labelEn: "Airplane",
    soundCueId: "Wuuush… terbang di langit",
    soundCueEn: "Whoosh… up in the sky",
    funFactId: "Sayap pesawat membantunya meluncur tinggi melewati awan putih.",
    funFactEn: "An airplane's wide wings help it soar calmly above the clouds.",
    imageUrl: "/media/play/images/plane.jpg",
    audioUrl: "/media/play/audio/plane.mp3",
    frequencyHz: 493.88,
    iconKey: "plane",
    toneClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

export interface MemoryItem {
  id: string;
  labelId: string;
  labelEn: string;
  colorClass: string;
  iconKey: "sun" | "moon" | "star" | "leaf" | "heart" | "cloud";
}

export const MEMORY_DECK_ITEMS: MemoryItem[] = [
  {
    id: "sun",
    labelId: "Matahari",
    labelEn: "Sun",
    colorClass: "bg-amber-50 text-amber-600 border-amber-200",
    iconKey: "sun",
  },
  {
    id: "moon",
    labelId: "Bulan",
    labelEn: "Moon",
    colorClass: "bg-teal-50 text-teal-700 border-teal-200",
    iconKey: "moon",
  },
  {
    id: "star",
    labelId: "Bintang",
    labelEn: "Star",
    colorClass: "bg-amber-50 text-amber-700 border-amber-200",
    iconKey: "star",
  },
  {
    id: "leaf",
    labelId: "Daun",
    labelEn: "Leaf",
    colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconKey: "leaf",
  },
  {
    id: "heart",
    labelId: "Hati",
    labelEn: "Heart",
    colorClass: "bg-rose-50 text-rose-600 border-rose-200",
    iconKey: "heart",
  },
  {
    id: "cloud",
    labelId: "Awan",
    labelEn: "Cloud",
    colorClass: "bg-surface-warm text-teal-700 border-line-strong",
    iconKey: "cloud",
  },
];

export interface StoryPage {
  textId: string;
  textEn: string;
  toneClass: string;
  iconKey: "sun" | "cloud" | "leaf" | "heart" | "star" | "moon" | "bird" | "apple";
  choice?: {
    promptId: string;
    promptEn: string;
    options: Array<{
      id: string;
      labelId: string;
      labelEn: string;
      replyId: string;
      replyEn: string;
    }>;
  };
}

export interface InteractiveStory {
  id: string;
  ageLabelId: string;
  ageLabelEn: string;
  domain: MilestoneDomain;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  pages: StoryPage[];
  discussionId: string;
  discussionEn: string;
}

export const INTERACTIVE_STORIES: InteractiveStory[] = [
  {
    id: "kiko-rain",
    ageLabelId: "2–4 Tahun",
    ageLabelEn: "2–4 Years",
    domain: "language",
    titleId: "Kiko dan Hujan Pertama",
    titleEn: "Kiko and the First Rain",
    summaryId: "Belajar mengenal cuaca, suara hujan, dan berbagi dengan teman.",
    summaryEn: "A gentle story about weather sounds and sharing with a friend.",
    pages: [
      {
        textId: "Pagi ini langit berubah kelabu. Awan lembut berkumpul di atas kebun.",
        textEn: "This morning the sky turned soft gray. Gentle clouds gathered above the garden.",
        toneClass: "bg-surface-warm text-teal-700",
        iconKey: "cloud",
      },
      {
        textId: "Tik… tik… tik… turunlah hujan pelan. Kiko mendengar suaranya dari jendela.",
        textEn: "Pitter… patter… soft rain began to fall. Kiko listened by the window.",
        toneClass: "bg-teal-50 text-teal-700",
        iconKey: "bird",
        choice: {
          promptId: "Apa yang sebaiknya Kiko bawa keluar?",
          promptEn: "What should Kiko bring outside?",
          options: [
            {
              id: "umbrella",
              labelId: "Payung kecil",
              labelEn: "A little umbrella",
              replyId: "Hebat! Payung membuat kepala Kiko tetap kering.",
              replyEn: "Wonderful! The umbrella keeps Kiko dry.",
            },
            {
              id: "boots",
              labelId: "Sepatu bot",
              labelEn: "Rain boots",
              replyId: "Seru! Sepatu bot siap melompat di genangan air kecil.",
              replyEn: "Fun! Rain boots are ready for gentle puddle hops.",
            },
          ],
        },
      },
      {
        textId: "Di taman, daun-daun hijau minum air hujan hingga segar kembali.",
        textEn: "In the garden, green leaves drank the rain and looked fresh again.",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "leaf",
      },
      {
        textId: "Saat hujan berhenti, matahari hangat muncul dan Kiko tersenyum.",
        textEn: "When the rain stopped, the warm sun peeked out and Kiko smiled.",
        toneClass: "bg-amber-50 text-amber-600",
        iconKey: "sun",
      },
      {
        textId: "Malamnya, Kiko tidur nyenyak sambil berterima kasih atas hari yang tenang.",
        textEn: "At night, Kiko slept peacefully, thankful for a calm and happy day.",
        toneClass: "bg-teal-50 text-teal-800",
        iconKey: "moon",
      },
    ],
    discussionId: "Tanyakan pada anak: suara hujan seperti apa? Apakah dia suka bau tanah setelah hujan?",
    discussionEn: "Ask your child: what sound does rain make? What does the garden smell like afterward?",
  },
  {
    id: "momo-share",
    ageLabelId: "2–5 Tahun",
    ageLabelEn: "2–5 Years",
    domain: "social_emotional",
    titleId: "Apel Merah Milik Momo",
    titleEn: "Momo's Red Apple",
    summaryId: "Mengenal rasa berbagi, bergantian, dan mengucapkan terima kasih.",
    summaryEn: "Learning to share, take turns, and say thank you.",
    pages: [
      {
        textId: "Momo punya dua apel merah manis di keranjang kecilnya.",
        textEn: "Momo had two sweet red apples in a little basket.",
        toneClass: "bg-rose-50 text-rose-600",
        iconKey: "apple",
      },
      {
        textId: "Temannya datang sambil menatap keranjang itu dengan lembut.",
        textEn: "A friend came by and looked kindly at the basket.",
        toneClass: "bg-amber-50 text-amber-600",
        iconKey: "heart",
        choice: {
          promptId: "Apa yang Momo katakan?",
          promptEn: "What can Momo say?",
          options: [
            {
              id: "share",
              labelId: "Mau makan bersama?",
              labelEn: "Want to share one?",
              replyId: "Manis sekali! Mereka tertawa dan makan bersama.",
              replyEn: "So kind! They smiled and ate together.",
            },
            {
              id: "later",
              labelId: "Aku potong jadi dua",
              labelEn: "Let's slice it in two",
              replyId: "Ide bagus! Berbagi membuat hati hangat.",
              replyEn: "Great idea! Sharing makes hearts feel warm.",
            },
          ],
        },
      },
      {
        textId: "Teman Momo tersenyum dan berkata: terima kasih, Momo!",
        textEn: "Momo's friend smiled and said: thank you, Momo!",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "star",
      },
      {
        textId: "Mereka lalu bermain bersama di bawah pohon rindang.",
        textEn: "Then they played together under a shady tree.",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "leaf",
      },
      {
        textId: "Berbagi sedikit hal membuat hari terasa lebih ceria.",
        textEn: "Sharing a little thing makes the whole day brighter.",
        toneClass: "bg-teal-50 text-teal-800",
        iconKey: "sun",
      },
    ],
    discussionId: "Ajak anak menyebut 1 benda yang pernah dia bagikan hari ini dan bagaimana perasaannya.",
    discussionEn: "Invite your child to name one thing they shared today and how it felt.",
  },
  {
    id: "nala-bedtime",
    ageLabelId: "2–4 Tahun",
    ageLabelEn: "2–4 Years",
    domain: "social_emotional",
    titleId: "Bintang Kecil Nala",
    titleEn: "Nala's Little Star",
    summaryId: "Rutinitas sebelum tidur yang tenang untuk membantu anak rileks.",
    summaryEn: "A calm bedtime wind-down story to help little ones relax.",
    pages: [
      {
        textId: "Matahari mulai turun perlahan. Langit berubah menjadi lembut dan tenang.",
        textEn: "The sun began to rest. The sky turned soft and quiet.",
        toneClass: "bg-amber-50 text-amber-600",
        iconKey: "sun",
      },
      {
        textId: "Nala merapikan mainan baloknya satu per satu ke dalam kotak.",
        textEn: "Nala put each little block back into the box, one by one.",
        toneClass: "bg-surface-warm text-teal-700",
        iconKey: "star",
        choice: {
          promptId: "Sebelum tidur, Nala mau apa dulu?",
          promptEn: "Before sleep, what should Nala do first?",
          options: [
            {
              id: "brush",
              labelId: "Sikat gigi",
              labelEn: "Brush teeth",
              replyId: "Bersih sekali! Gigi Nala siap beristirahat.",
              replyEn: "So clean! Nala's teeth are ready for rest.",
            },
            {
              id: "hug",
              labelId: "Peluk hangat",
              labelEn: "Warm hug",
              replyId: "Pelukan hangat membuat tubuh Nala merasa aman.",
              replyEn: "A warm hug helps Nala feel safe and calm.",
            },
          ],
        },
      },
      {
        textId: "Bulan menyapa dari balik awan dengan cahaya lembut.",
        textEn: "The moon waved gently from behind the clouds.",
        toneClass: "bg-teal-50 text-teal-700",
        iconKey: "moon",
      },
      {
        textId: "Tarik napas pelan… hembuskan pelan… seperti angin malam.",
        textEn: "Breathe in slowly… breathe out softly… like the night breeze.",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "cloud",
      },
      {
        textId: "Selamat tidur, Nala. Sampai jumpa di pagi yang cerah.",
        textEn: "Goodnight, Nala. See you in the bright morning.",
        toneClass: "bg-rose-50 text-rose-600",
        iconKey: "heart",
      },
    ],
    discussionId: "Praktikkan 2 kali napas pelan bersama anak sebelum lampu dimatikan.",
    discussionEn: "Take two slow gentle breaths together before turning off the light.",
  },
  {
    id: "bima-bird",
    ageLabelId: "3–5 Tahun",
    ageLabelEn: "3–5 Years",
    domain: "language",
    titleId: "Lagu Burung Pagi",
    titleEn: "The Morning Bird Song",
    summaryId: "Menyimak suara alam, berhitung pelan, dan mengenal warna.",
    summaryEn: "Listening to nature sounds, gentle counting, and spotting colors.",
    pages: [
      {
        textId: "Pagi yang cerah dimulai dengan kicau burung kecil di dahan pohon.",
        textEn: "A bright morning began with a little bird singing on a branch.",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "bird",
      },
      {
        textId: "Bima menghitung bersama: satu… dua… tiga daun hijau bergoyang.",
        textEn: "Bima counted softly: one… two… three green leaves swaying.",
        toneClass: "bg-emerald-50 text-emerald-700",
        iconKey: "leaf",
        choice: {
          promptId: "Bima ingin menyapa burung dengan cara apa?",
          promptEn: "How should Bima greet the bird?",
          options: [
            {
              id: "wave",
              labelId: "Melambai pelan",
              labelEn: "Wave gently",
              replyId: "Burung tidak kaget dan berkicau lebih riang.",
              replyEn: "The bird felt safe and sang happily.",
            },
            {
              id: "hum",
              labelId: "Bersenandung lembut",
              labelEn: "Hum softly",
              replyId: "Indah sekali! Mereka seperti bernyanyi bersama.",
              replyEn: "So lovely! It sounded like a gentle duet.",
            },
          ],
        },
      },
      {
        textId: "Matahari menghangatkan pipi Bima saat dia tersenyum lebar.",
        textEn: "The warm sun brushed Bima's cheeks as he gave a big smile.",
        toneClass: "bg-amber-50 text-amber-600",
        iconKey: "sun",
      },
      {
        textId: "Awan putih bergerak pelan seperti kapas di langit biru.",
        textEn: "White clouds drifted slowly like soft cotton in the sky.",
        toneClass: "bg-surface-warm text-teal-700",
        iconKey: "cloud",
      },
      {
        textId: "Alam selalu punya banyak suara lembut untuk didengarkan bersama.",
        textEn: "Nature always has gentle sounds waiting to be heard together.",
        toneClass: "bg-teal-50 text-teal-800",
        iconKey: "heart",
      },
    ],
    discussionId: "Ajak anak diam 10 detik dan sebutkan 2 suara yang terdengar di sekitar rumah.",
    discussionEn: "Pause quietly for 10 seconds and name two sounds you can hear nearby.",
  },
];

// ── Custom Family Content Bank (Fase 2 & 3) ──

export const soundCategories = ["animals", "instruments", "vehicles"] as const;

export const soundIconKeys = [
  "cat",
  "dog",
  "bird",
  "fish",
  "music",
  "drum",
  "bell",
  "radio",
  "car",
  "bus",
  "train",
  "plane",
] as const;

export const storyIconKeys = [
  "sun",
  "cloud",
  "leaf",
  "heart",
  "star",
  "moon",
  "bird",
  "apple",
] as const;

export const customSoundItemInput = z
  .object({
    category: z.enum(soundCategories),
    labelId: z.string().trim().min(1).max(80),
    labelEn: z.string().trim().min(1).max(80),
    soundCueId: z.string().trim().min(1).max(160),
    soundCueEn: z.string().trim().min(1).max(160),
    funFactId: z.string().trim().min(1).max(300),
    funFactEn: z.string().trim().min(1).max(300),
    imageUrl: z.string().trim().url().max(500).nullable().optional().or(z.literal("")),
    audioUrl: z.string().trim().url().max(500).nullable().optional().or(z.literal("")),
    iconKey: z.enum(soundIconKeys).default("music"),
  })
  .strict();

export type CustomSoundItemInput = z.infer<typeof customSoundItemInput>;

export interface CustomSoundItem extends Omit<SoundGameItem, "imageUrl" | "audioUrl"> {
  imageUrl: string | null;
  audioUrl: string | null;
  isCustom: true;
  createdAt: string;
}

const storyChoiceOptionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  labelId: z.string().trim().min(1).max(100),
  labelEn: z.string().trim().min(1).max(100),
  replyId: z.string().trim().min(1).max(200),
  replyEn: z.string().trim().min(1).max(200),
});

const storyPageSchema = z.object({
  textId: z.string().trim().min(1).max(400),
  textEn: z.string().trim().min(1).max(400),
  toneClass: z.string().trim().min(1).max(80).default("bg-teal-50 text-teal-700"),
  iconKey: z.enum(storyIconKeys).default("star"),
  choice: z
    .object({
      promptId: z.string().trim().min(1).max(200),
      promptEn: z.string().trim().min(1).max(200),
      options: z.array(storyChoiceOptionSchema).min(2).max(2),
    })
    .optional(),
});

export const customStoryInput = z
  .object({
    ageLabelId: z.string().trim().min(1).max(40).default("2–5 Tahun"),
    ageLabelEn: z.string().trim().min(1).max(40).default("2–5 Years"),
    domain: z.enum(milestoneDomains).default("language"),
    titleId: z.string().trim().min(1).max(160),
    titleEn: z.string().trim().min(1).max(160),
    summaryId: z.string().trim().min(1).max(300),
    summaryEn: z.string().trim().min(1).max(300),
    pages: z.array(storyPageSchema).min(2).max(8),
    discussionId: z.string().trim().min(1).max(300),
    discussionEn: z.string().trim().min(1).max(300),
  })
  .strict();

export type CustomStoryInput = z.infer<typeof customStoryInput>;

export interface CustomStory extends InteractiveStory {
  isCustom: true;
  createdAt: string;
}

export interface FamilyPlayBank {
  soundItems: CustomSoundItem[];
  stories: CustomStory[];
}

export const aiStoryRequestInput = z
  .object({
    theme: z.string().trim().min(2).max(200),
    childName: z.string().trim().max(60).optional(),
    moralMessage: z.string().trim().max(200).optional(),
    domain: z.enum(milestoneDomains).optional(),
  })
  .strict();

export type AiStoryRequestInput = z.infer<typeof aiStoryRequestInput>;

export const aiSoundItemRequestInput = z
  .object({
    name: z.string().trim().min(1).max(80),
    category: z.enum(soundCategories),
  })
  .strict();

export type AiSoundItemRequestInput = z.infer<typeof aiSoundItemRequestInput>;
