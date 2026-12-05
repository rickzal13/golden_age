import { z } from "zod";
import { type ChildMilestoneItem, DOMAIN_LABELS, type MilestoneDomain } from "./milestones";
import { validDate } from "./vaccinations";

export const KPSP_AGES = [3, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48, 54, 60] as const;
export type KpspAge = (typeof KPSP_AGES)[number];

export const kpspInterpretations = ["appropriate", "doubtful", "deviation"] as const;
export type KpspInterpretation = (typeof kpspInterpretations)[number];

export interface KpspInterpretationInfo {
  code: "S" | "M" | "P";
  label: string;
  recommendation: string;
}

export const KPSP_INTERPRETATION_META: Record<KpspInterpretation, KpspInterpretationInfo> = {
  appropriate: {
    code: "S",
    label: "Sesuai (S)",
    recommendation:
      "Perkembangan anak sesuai tahap usianya. Lanjutkan stimulasi rutin setiap hari dan ulangi KPSP pada jadwal usia berikutnya.",
  },
  doubtful: {
    code: "M",
    label: "Meragukan (M)",
    recommendation:
      "Lakukan stimulasi perkembangan lebih intensif selama 2 minggu, lalu lakukan skrining KPSP ulang. Jika hasil tetap meragukan, konsultasikan ke tenaga kesehatan.",
  },
  deviation: {
    code: "P",
    label: "Kemungkinan Penyimpangan (P)",
    recommendation:
      "Disarankan segera berkonsultasi ke dokter anak, klinik tumbuh kembang, atau Puskesmas (layanan SDIDTK) untuk evaluasi dan intervensi dini.",
  },
};

export interface KpspQuestion {
  id: string;
  ageMonths: KpspAge;
  questionNumber: number;
  domain: MilestoneDomain;
  questionText: string;
  instructionText: string | null;
}

export interface KpspQuestionGroup {
  ageMonths: KpspAge;
  label: string;
  questions: KpspQuestion[];
}

export interface KpspScreeningRecord {
  id: string;
  ageMonths: KpspAge;
  screeningDate: string;
  answers: boolean[];
  yesCount: number;
  totalQuestions: number;
  interpretation: KpspInterpretation;
  notes: string | null;
  createdAt: string;
}

export interface RedFlagAlert {
  milestoneId: string;
  code: string;
  title: string;
  domain: MilestoneDomain;
  domainLabel: string;
  ageRange: string;
  expectedMaxMonths: number;
  severity: "moderate" | "high";
  message: string;
}

export interface StimulationTip {
  id: string;
  domain: MilestoneDomain;
  domainLabel: string;
  title: string;
  activity: string;
}

export interface KpspOverview {
  childAgeMonths: number;
  recommendedKpspAge: KpspAge;
  questionGroups: KpspQuestionGroup[];
  screenings: KpspScreeningRecord[];
  latestScreening: KpspScreeningRecord | null;
  redFlags: RedFlagAlert[];
  stimulationTips: StimulationTip[];
}

export const submitKpspInput = z
  .object({
    ageMonths: z
      .number()
      .int()
      .refine((v) => (KPSP_AGES as readonly number[]).includes(v), "Usia KPSP tidak valid"),
    screeningDate: z.string().refine(validDate, "Tanggal skrining tidak valid"),
    answers: z.array(z.boolean()).min(1, "Jawaban KPSP wajib diisi").max(20),
    notes: z.string().max(1000).nullable().optional(),
  })
  .strict();

export type SubmitKpspInput = z.infer<typeof submitKpspInput>;

/** Menentukan jadwal usia KPSP standar Kemenkes yang sesuai dengan usia anak saat ini. */
export function getRecommendedKpspAge(childAgeMonths: number): KpspAge {
  let matched: KpspAge = KPSP_AGES[0];
  for (const age of KPSP_AGES) {
    if (childAgeMonths >= age) {
      matched = age;
    } else {
      break;
    }
  }
  return matched;
}

/** Menghitung jumlah jawaban "Ya" dan interpretasi klinis KPSP (S / M / P). */
export function calculateKpspResult(answers: boolean[]): {
  yesCount: number;
  totalQuestions: number;
  interpretation: KpspInterpretation;
} {
  const totalQuestions = answers.length;
  const yesCount = answers.filter(Boolean).length;

  let interpretation: KpspInterpretation;
  if (totalQuestions === 0) {
    interpretation = "deviation";
  } else if (yesCount >= Math.max(1, totalQuestions - 1)) {
    interpretation = "appropriate";
  } else if (yesCount >= Math.max(1, totalQuestions - 3)) {
    interpretation = "doubtful";
  } else {
    interpretation = "deviation";
  }

  return { yesCount, totalQuestions, interpretation };
}

/** Mendeteksi tanda bahaya dari milestone usia terdahulu yang belum tercatat tercapai. */
export function evaluateMilestoneRedFlags(
  childAgeMonths: number,
  items: ChildMilestoneItem[],
): RedFlagAlert[] {
  return items
    .filter((item) => !item.achieved && childAgeMonths > item.ageEndMonths)
    .map((item) => {
      const delayMonths = childAgeMonths - item.ageEndMonths;
      const severity: "moderate" | "high" = delayMonths >= 3 ? "high" : "moderate";
      const domainLabel = DOMAIN_LABELS[item.domain];

      return {
        milestoneId: item.id,
        code: item.code,
        title: item.title,
        domain: item.domain,
        domainLabel,
        ageRange: item.ageRange,
        expectedMaxMonths: item.ageEndMonths,
        severity,
        message: `Kemampuan "${item.title}" (${domainLabel}) umumnya tercapai hingga usia ${item.ageEndMonths} bulan.`,
      };
    });
}

const STIMULATION_GUIDES: Record<
  "0-6" | "6-12" | "12-24" | "24-36" | "36-60",
  Omit<StimulationTip, "domainLabel">[]
> = {
  "0-6": [
    {
      id: "stim-0-6-gm",
      domain: "gross_motor",
      title: "Tummy Time Terjadwal",
      activity:
        "Tengkurapkan bayi 3–5 menit beberapa kali sehari saat terjaga dan letakkan mainan warna cerah di depannya untuk melatih otot leher dan punggung.",
    },
    {
      id: "stim-0-6-fm",
      domain: "fine_motor",
      title: "Latihan Meraih & Menggenggam",
      activity:
        "Gantung atau sodorkan mainan berbunyi lembut dalam jarak jangkauan bayi agar ia belajar mengarahkan tangan dan menggenggam.",
    },
    {
      id: "stim-0-6-lg",
      domain: "language",
      title: "Ajak Mengobrol & Tatap Muka",
      activity:
        "Tirukan suara celoteh bayi sambil tersenyum dan melakukan kontak mata untuk merangsang komunikasi dua arah.",
    },
  ],
  "6-12": [
    {
      id: "stim-6-12-gm",
      domain: "gross_motor",
      title: "Bermain Merangkak & Duduk",
      activity:
        "Letakkan bola atau mainan favorit sedikit di luar jangkauan saat bayi duduk atau tengkurap untuk memotivasi ia berguling, duduk seimbang, atau merangkak.",
    },
    {
      id: "stim-6-12-fm",
      domain: "fine_motor",
      title: "Finger Food & Memindahkan Benda",
      activity:
        "Latih menjimpit benda kecil yang aman (misalnya potongan buah lunak) menggunakan ibu jari dan telunjuk.",
    },
    {
      id: "stim-6-12-se",
      domain: "social_emotional",
      title: "Permainan Cilukba",
      activity:
        "Bermain cilukba dan melambaikan tangan (dadah) membantu pemahaman konsep objek permanen dan interaksi sosial.",
    },
  ],
  "12-24": [
    {
      id: "stim-12-24-gm",
      domain: "gross_motor",
      title: "Berjalan & Menendang Bola",
      activity:
        "Ajak anak berjalan di permukaan aman sambil mendorong mainan beroda atau menendang bola besar.",
    },
    {
      id: "stim-12-24-fm",
      domain: "fine_motor",
      title: "Menumpuk Balok & Mencoret",
      activity:
        "Sediakan 2–4 balok besar untuk ditumpuk serta krayon tebal agar anak belajar mengoordinasikan jari.",
    },
    {
      id: "stim-12-24-lg",
      domain: "language",
      title: "Tunjuk & Sebutkan Benda",
      activity:
        "Bacakan buku bergambar setiap hari, sebutkan nama objek dengan jelas, dan dorong anak menirukan kata sederhana.",
    },
  ],
  "24-36": [
    {
      id: "stim-24-36-gm",
      domain: "gross_motor",
      title: "Melompat & Berdiri Satu Kaki",
      activity:
        "Ajak anak melompat dengan kedua kaki bersamaan di atas garis lantai atau berjalan jinjit sambil bermain.",
    },
    {
      id: "stim-24-36-lg",
      domain: "language",
      title: "Kalimat 2–3 Kata & Bercerita",
      activity:
        "Ajukan pertanyaan terbuka sederhana tentang kegiatan sehari-hari dan dorong anak menjawab dengan kalimat pendek.",
    },
    {
      id: "stim-24-36-se",
      domain: "social_emotional",
      title: "Berlatih Mandiri & Bergantian",
      activity:
        "Libatkan anak melepas pakaian sederhana, mencuci tangan, serta bermain bergiliran bersama anggota keluarga.",
    },
  ],
  "36-60": [
    {
      id: "stim-36-60-gm",
      domain: "gross_motor",
      title: "Keseimbangan & Olahraga Ringan",
      activity:
        "Latih melompat satu kaki, menangkap bola dengan kedua tangan, dan berjalan mengikuti garis lurus.",
    },
    {
      id: "stim-36-60-fm",
      domain: "fine_motor",
      title: "Menggambar Bentuk & Mengancing",
      activity:
        "Ajak anak menggambar lingkaran atau orang sederhana, serta berlatih mengancingkan baju sendiri.",
    },
    {
      id: "stim-36-60-lg",
      domain: "language",
      title: "Mengenal Warna, Angka & Cerita",
      activity:
        "Ajak anak menceritakan kembali isi buku cerita dan mengenal 3–4 warna dasar melalui permainan sortir benda.",
    },
  ],
};

/** Mengembalikan daftar rekomendasi stimulasi harian sesuai usia anak (bulan). */
export function getStimulationTipsForAge(ageMonths: number): StimulationTip[] {
  let bracket: keyof typeof STIMULATION_GUIDES = "0-6";
  if (ageMonths >= 36) bracket = "36-60";
  else if (ageMonths >= 24) bracket = "24-36";
  else if (ageMonths >= 12) bracket = "12-24";
  else if (ageMonths >= 6) bracket = "6-12";

  return STIMULATION_GUIDES[bracket].map((tip) => ({
    ...tip,
    domainLabel: DOMAIN_LABELS[tip.domain],
  }));
}
