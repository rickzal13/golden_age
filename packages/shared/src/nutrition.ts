import { z } from "zod";
import { validDate } from "./vaccinations";

export const feedingTypes = ["breastmilk", "formula", "solid"] as const;
export type FeedingType = (typeof feedingTypes)[number];

export const FEEDING_TYPE_LABELS: Record<FeedingType, string> = {
  breastmilk: "ASI",
  formula: "Susu Formula",
  solid: "MPASI / Makanan",
};

export const mealSlots = ["breakfast", "lunch", "dinner", "snack", "other"] as const;
export type MealSlot = (typeof mealSlots)[number];

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Pagi",
  lunch: "Siang",
  dinner: "Malam",
  snack: "Selingan",
  other: "Lainnya",
};

export const foodTextures = ["puree", "mashed", "finger_food", "family_food"] as const;
export type FoodTexture = (typeof foodTextures)[number];

export const TEXTURE_LABELS: Record<FoodTexture, string> = {
  puree: "Lumat / Saring",
  mashed: "Cincang Halus / Tim",
  finger_food: "Makanan Genggam",
  family_food: "Makanan Keluarga",
};

export const mealPortions = ["finished", "half", "little", "refused"] as const;
export type MealPortion = (typeof mealPortions)[number];

export const PORTION_LABELS: Record<MealPortion, string> = {
  finished: "Habis",
  half: "Setengah",
  little: "Sedikit",
  refused: "Menolak",
};

export const foodGroups = [
  "carbohydrate",
  "animal_protein",
  "plant_protein",
  "vegetable_fruit",
  "fat_oil",
] as const;
export type FoodGroup = (typeof foodGroups)[number];

export const FOOD_GROUP_LABELS: Record<FoodGroup, string> = {
  carbohydrate: "Karbohidrat",
  animal_protein: "Protein Hewani",
  plant_protein: "Protein Nabati",
  vegetable_fruit: "Sayur & Buah",
  fat_oil: "Lemak Tambahan",
};

export const breastSides = ["left", "right", "both"] as const;
export type BreastSide = (typeof breastSides)[number];

export const BREAST_SIDE_LABELS: Record<BreastSide, string> = {
  left: "Kiri",
  right: "Kanan",
  both: "Keduanya",
};

export interface NutritionLogItem {
  id: string;
  logDate: string;
  loggedAt: string;
  feedingType: FeedingType;
  mealSlot: MealSlot | null;
  foodName: string | null;
  texture: FoodTexture | null;
  portion: MealPortion | null;
  foodGroups: FoodGroup[];
  volumeMl: number | null;
  durationMinutes: number | null;
  breastSide: BreastSide | null;
  hasReaction: boolean;
  reactionNotes: string | null;
  notes: string | null;
  createdAt: string;
}

export interface AgeNutritionGuidance {
  ageLabel: string;
  recommendedTexture: string;
  frequency: string;
  portionGuide: string;
  clinicalNote: string;
}

export interface DailyNutritionSummary {
  totalLogs: number;
  breastfeedingSessions: number;
  breastfeedingMinutes: number;
  milkVolumeMl: number;
  solidMealsCount: number;
  foodGroupsCovered: FoodGroup[];
  reactionCount: number;
}

export interface NutritionOverview {
  childAgeMonths: number;
  selectedDate: string;
  guidance: AgeNutritionGuidance;
  dailySummary: DailyNutritionSummary;
  logs: NutritionLogItem[];
  recentReactions: NutritionLogItem[];
}

const nutritionLogBaseSchema = z.object({
  logDate: z.string().refine(validDate, "Tanggal catatan tidak valid"),
  loggedAt: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam harus HH:mm")
    .default("08:00"),
  feedingType: z.enum(feedingTypes),
  mealSlot: z.enum(mealSlots).nullable().optional(),
  foodName: z.string().max(255).nullable().optional(),
  texture: z.enum(foodTextures).nullable().optional(),
  portion: z.enum(mealPortions).nullable().optional(),
  foodGroups: z.array(z.enum(foodGroups)).max(5).default([]),
  volumeMl: z.number().int().min(0).max(2000).nullable().optional(),
  durationMinutes: z.number().int().min(1).max(240).nullable().optional(),
  breastSide: z.enum(breastSides).nullable().optional(),
  hasReaction: z.boolean().default(false),
  reactionNotes: z.string().max(500).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const createNutritionLogInput = nutritionLogBaseSchema.strict();
export type CreateNutritionLogInput = z.infer<typeof createNutritionLogInput>;

export const updateNutritionLogInput = nutritionLogBaseSchema.partial().strict();
export type UpdateNutritionLogInput = z.infer<typeof updateNutritionLogInput>;

/** Mengembalikan panduan MPASI/nutrisi berbasis usia sesuai pedoman Kemenkes RI & IDAI. */
export function getNutritionGuidanceForAge(ageMonths: number): AgeNutritionGuidance {
  if (ageMonths < 6) {
    return {
      ageLabel: "0–5 Bulan",
      recommendedTexture: "ASI Eksklusif (cair)",
      frequency: "Sesuai permintaan bayi (8–12 kali/hari)",
      portionGuide: "ASI saja tanpa tambahan air/makanan lain",
      clinicalNote:
        "Usia di bawah 6 bulan difokuskan pada ASI eksklusif kecuali ada indikasi medis dari dokter.",
    };
  }
  if (ageMonths < 9) {
    return {
      ageLabel: "6–8 Bulan",
      recommendedTexture: "Lumat & saring (puree kental)",
      frequency: "2–3x makan utama + 1–2x selingan",
      portionGuide: "Mulai 2–3 sdm bertahap hingga ½ mangkok (125 ml)",
      clinicalNote:
        "Kenalkan menu tunggal/4 bintang sejak awal dengan protein hewani dan lemak tambahan.",
    };
  }
  if (ageMonths < 12) {
    return {
      ageLabel: "9–11 Bulan",
      recommendedTexture: "Cincang halus, cincang kasar, & finger food",
      frequency: "3–4x makan utama + 1–2x selingan",
      portionGuide: "½ hingga ¾ mangkok ukuran 250 ml (125–200 ml)",
      clinicalNote:
        "Tingkatkan tekstur secara bertahap agar bayi berlatih mengunyah dan menggenggam makanan.",
    };
  }
  if (ageMonths < 24) {
    return {
      ageLabel: "12–23 Bulan",
      recommendedTexture: "Makanan keluarga (dipotong/cincang kecil)",
      frequency: "3–4x makan utama + 1–2x selingan",
      portionGuide: "¾ hingga 1 mangkok ukuran 250 ml (200–250 ml)",
      clinicalNote:
        "Anak sudah dapat mengonsumsi menu keluarga rendah garam/gula dengan porsi gizi seimbang.",
    };
  }
  return {
    ageLabel: "24+ Bulan",
    recommendedTexture: "Makanan keluarga reguler",
    frequency: "3x makan utama + 2x selingan sehat",
    portionGuide: "1 porsi piring anak gizi seimbang",
    clinicalNote:
      "Pastikan variasi karbohidrat, protein hewani, sayur/buah, dan cukup cairan setiap hari.",
  };
}

/** Menghitung ringkasan asupan harian dari daftar log nutrisi pada tanggal terpilih. */
export function calculateDailyNutritionSummary(logs: NutritionLogItem[]): DailyNutritionSummary {
  let breastfeedingSessions = 0;
  let breastfeedingMinutes = 0;
  let milkVolumeMl = 0;
  let solidMealsCount = 0;
  let reactionCount = 0;
  const covered = new Set<FoodGroup>();

  for (const log of logs) {
    if (log.feedingType === "breastmilk") {
      breastfeedingSessions += 1;
      breastfeedingMinutes += log.durationMinutes ?? 0;
      milkVolumeMl += log.volumeMl ?? 0;
    } else if (log.feedingType === "formula") {
      milkVolumeMl += log.volumeMl ?? 0;
    } else if (log.feedingType === "solid") {
      solidMealsCount += 1;
      for (const group of log.foodGroups) {
        covered.add(group);
      }
    }

    if (log.hasReaction) {
      reactionCount += 1;
    }
  }

  return {
    totalLogs: logs.length,
    breastfeedingSessions,
    breastfeedingMinutes,
    milkVolumeMl,
    solidMealsCount,
    foodGroupsCovered: foodGroups.filter((group) => covered.has(group)),
    reactionCount,
  };
}
