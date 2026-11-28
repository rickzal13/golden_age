import type { AgeRangeKey, MilestoneDomain } from "@golden-age/shared";
import { loadEnv } from "../../env";
import { createDb } from "../../lib/db";
import { developmentalMilestones } from "../../lib/db/schema";

const db = createDb(loadEnv());

interface SeedMilestone {
  code: string;
  ageRange: AgeRangeKey;
  ageStartMonths: number;
  ageEndMonths: number;
  domain: MilestoneDomain;
  title: string;
  description: string;
  orderIndex: number;
}

export const MILESTONES_SEED_DATA: SeedMilestone[] = [
  // ── 0-3 Bulan ──
  {
    code: "MS:0-3:GM-01",
    ageRange: "0-3",
    ageStartMonths: 0,
    ageEndMonths: 3,
    domain: "gross_motor",
    title: "Mengangkat Kepala Sejenak",
    description: "Saat posisi tengkurap, mampu mengangkat kepala 45 derajat selama beberapa detik.",
    orderIndex: 1,
  },
  {
    code: "MS:0-3:FM-01",
    ageRange: "0-3",
    ageStartMonths: 0,
    ageEndMonths: 3,
    domain: "fine_motor",
    title: "Membuka & Menggenggam Jari",
    description:
      "Mulai membuka jari-jari tangan dari posisi mengepal dan menggenggam refleks saat telapak disentuh.",
    orderIndex: 2,
  },
  {
    code: "MS:0-3:LG-01",
    ageRange: "0-3",
    ageStartMonths: 0,
    ageEndMonths: 3,
    domain: "language",
    title: "Mengeluarkan Suara Vokal (Cooing)",
    description:
      "Mengeluarkan suara vokal lembut seperti 'ooh' atau 'aah' saat diajak berinteraksi.",
    orderIndex: 3,
  },
  {
    code: "MS:0-3:SE-01",
    ageRange: "0-3",
    ageStartMonths: 0,
    ageEndMonths: 3,
    domain: "social_emotional",
    title: "Tersenyum Spontan / Sosial",
    description: "Tersenyum saat melihat wajah orang tua atau diajak berbicara.",
    orderIndex: 4,
  },

  // ── 3-6 Bulan ──
  {
    code: "MS:3-6:GM-01",
    ageRange: "3-6",
    ageStartMonths: 3,
    ageEndMonths: 6,
    domain: "gross_motor",
    title: "Berguling & Menopang Dada",
    description:
      "Mampu berguling dari telentang ke tengkurap dan menopang dada dengan kedua lengan.",
    orderIndex: 1,
  },
  {
    code: "MS:3-6:FM-01",
    ageRange: "3-6",
    ageStartMonths: 3,
    ageEndMonths: 6,
    domain: "fine_motor",
    title: "Meraih Mainan Dekatnya",
    description: "Meraih dan menggenggam benda atau mainan yang diletakkan di jangkauan tangannya.",
    orderIndex: 2,
  },
  {
    code: "MS:3-6:LG-01",
    ageRange: "3-6",
    ageStartMonths: 3,
    ageEndMonths: 6,
    domain: "language",
    title: "Mengoceh (Babbling Konsonan)",
    description: "Mengeluarkan celotehan bersuku kata seperti 'ba-ba', 'da-da', atau 'ma-ma'.",
    orderIndex: 3,
  },
  {
    code: "MS:3-6:SE-01",
    ageRange: "3-6",
    ageStartMonths: 3,
    ageEndMonths: 6,
    domain: "social_emotional",
    title: "Tertawa & Mengenali Wajah",
    description: "Tertawa lepas saat diajak bercanda dan senang bermain cilukba.",
    orderIndex: 4,
  },

  // ── 6-9 Bulan ──
  {
    code: "MS:6-9:GM-01",
    ageRange: "6-9",
    ageStartMonths: 6,
    ageEndMonths: 9,
    domain: "gross_motor",
    title: "Duduk Mandiri Tanpa Bantuan",
    description: "Dapat duduk sendiri tanpa disangga kedua tangan dengan stabil dan seimbang.",
    orderIndex: 1,
  },
  {
    code: "MS:6-9:FM-01",
    ageRange: "6-9",
    ageStartMonths: 6,
    ageEndMonths: 9,
    domain: "fine_motor",
    title: "Menjumput Benda Kecil",
    description:
      "Menjumput benda kecil menggunakan ibu jari dan jari telunjuk (pincer grasp awal).",
    orderIndex: 2,
  },
  {
    code: "MS:6-9:LG-01",
    ageRange: "6-9",
    ageStartMonths: 6,
    ageEndMonths: 9,
    domain: "language",
    title: "Merespons Panggilan Nama",
    description: "Menoleh dan menatap langsung ketika namanya dipanggil.",
    orderIndex: 3,
  },
  {
    code: "MS:6-9:SE-01",
    ageRange: "6-9",
    ageStartMonths: 6,
    ageEndMonths: 9,
    domain: "social_emotional",
    title: "Melambaikan Tangan (Dadah)",
    description: "Menirukan lambaian tangan 'dadah' dan menunjukkan kelekatan kuat pada orang tua.",
    orderIndex: 4,
  },

  // ── 9-12 Bulan ──
  {
    code: "MS:9-12:GM-01",
    ageRange: "9-12",
    ageStartMonths: 9,
    ageEndMonths: 12,
    domain: "gross_motor",
    title: "Berdiri Berpegangan / Merambat",
    description:
      "Mampu berdiri dengan berpegangan pada furnitur (cruising) dan melangkah beberapa langkah.",
    orderIndex: 1,
  },
  {
    code: "MS:9-12:FM-01",
    ageRange: "9-12",
    ageStartMonths: 9,
    ageEndMonths: 12,
    domain: "fine_motor",
    title: "Memasukkan Benda ke Wadah",
    description:
      "Memasukkan dan mengeluarkan mainan kecil dari dalam kotak atau cangkir secara sengaja.",
    orderIndex: 2,
  },
  {
    code: "MS:9-12:LG-01",
    ageRange: "9-12",
    ageStartMonths: 9,
    ageEndMonths: 12,
    domain: "language",
    title: "Kata Pertama Bermakna",
    description:
      "Mengucapkan minimal 1-2 kata bermakna spesifik (misalnya: 'mama', 'papa', 'baba').",
    orderIndex: 3,
  },
  {
    code: "MS:9-12:SE-01",
    ageRange: "9-12",
    ageStartMonths: 9,
    ageEndMonths: 12,
    domain: "social_emotional",
    title: "Menunjuk untuk Meminta",
    description: "Menunjuk benda atau sesuatu yang diinginkan menggunakan jari telunjuk.",
    orderIndex: 4,
  },

  // ── 12-18 Bulan ──
  {
    code: "MS:12-18:GM-01",
    ageRange: "12-18",
    ageStartMonths: 12,
    ageEndMonths: 18,
    domain: "gross_motor",
    title: "Berjalan Mandiri",
    description: "Mampu berjalan beberapa langkah tanpa berpegangan dengan keseimbangan stabil.",
    orderIndex: 1,
  },
  {
    code: "MS:12-18:FM-01",
    ageRange: "12-18",
    ageStartMonths: 12,
    ageEndMonths: 18,
    domain: "fine_motor",
    title: "Menyusun Menara 2-3 Balok",
    description: "Mampu menyusun 2 hingga 3 balok mainan ke atas tanpa roboh.",
    orderIndex: 2,
  },
  {
    code: "MS:12-18:LG-01",
    ageRange: "12-18",
    ageStartMonths: 12,
    ageEndMonths: 18,
    domain: "language",
    title: "Memahami Instruksi Sederhana",
    description: "Mengerti dan mengikuti instruksi 1 tahap (misal: 'berikan bolanya ke ibu').",
    orderIndex: 3,
  },
  {
    code: "MS:12-18:SE-01",
    ageRange: "12-18",
    ageStartMonths: 12,
    ageEndMonths: 18,
    domain: "social_emotional",
    title: "Makan & Minum Sendiri",
    description: "Mampu minum dari cangkir dan mencoba makan sendiri dengan sendok.",
    orderIndex: 4,
  },

  // ── 18-24 Bulan ──
  {
    code: "MS:18-24:GM-01",
    ageRange: "18-24",
    ageStartMonths: 18,
    ageEndMonths: 24,
    domain: "gross_motor",
    title: "Menendang Bola & Berlari",
    description: "Dapat menendang bola ke depan tanpa terjatuh dan berlari kecil dengan lincah.",
    orderIndex: 1,
  },
  {
    code: "MS:18-24:FM-01",
    ageRange: "18-24",
    ageStartMonths: 18,
    ageEndMonths: 24,
    domain: "fine_motor",
    title: "Mencoret Garis di Kertas",
    description: "Memegang krayon dan membuat coretan garis atau bentuk sederhana di atas kertas.",
    orderIndex: 2,
  },
  {
    code: "MS:18-24:LG-01",
    ageRange: "18-24",
    ageStartMonths: 18,
    ageEndMonths: 24,
    domain: "language",
    title: "Merangkai 2 Kata",
    description: "Menggabungkan minimal 2 kata bermakna (misal: 'mau susu', 'mama pergi').",
    orderIndex: 3,
  },
  {
    code: "MS:18-24:SE-01",
    ageRange: "18-24",
    ageStartMonths: 18,
    ageEndMonths: 24,
    domain: "social_emotional",
    title: "Bermain Bersama & Meniru",
    description:
      "Bermain berdampingan dengan anak lain dan senang meniru aktivitas orang dewasa di rumah.",
    orderIndex: 4,
  },

  // ── 24-36 Bulan (2-3 Tahun) ──
  {
    code: "MS:24-36:GM-01",
    ageRange: "24-36",
    ageStartMonths: 24,
    ageEndMonths: 36,
    domain: "gross_motor",
    title: "Melompat di Tempat & Naik Tangga",
    description: "Mampu melompat dengan kedua kaki bersamaan dan menaiki tangga bergantian kaki.",
    orderIndex: 1,
  },
  {
    code: "MS:24-36:FM-01",
    ageRange: "24-36",
    ageStartMonths: 24,
    ageEndMonths: 36,
    domain: "fine_motor",
    title: "Memutar Tutup Botol / Menara 6 Balok",
    description: "Mampu memutar tutup botol atau kenop pintu serta menumpuk 6 balok.",
    orderIndex: 2,
  },
  {
    code: "MS:24-36:LG-01",
    ageRange: "24-36",
    ageStartMonths: 24,
    ageEndMonths: 36,
    domain: "language",
    title: "Berbicara Kalimat 3 Kata",
    description: "Bisa menggunakan kalimat 3 kata atau lebih dan menyebutkan nama sendiri.",
    orderIndex: 3,
  },
  {
    code: "MS:24-36:SE-01",
    ageRange: "24-36",
    ageStartMonths: 24,
    ageEndMonths: 36,
    domain: "social_emotional",
    title: "Menyatakan Keinginan & Berpakaian",
    description: "Dapat memakai baju sederhana sendiri dan mengekspresikan beragam emosi.",
    orderIndex: 4,
  },

  // ── 36-48 Bulan (3-4 Tahun) ──
  {
    code: "MS:36-48:GM-01",
    ageRange: "36-48",
    ageStartMonths: 36,
    ageEndMonths: 48,
    domain: "gross_motor",
    title: "Berdiri Satu Kaki & Mengayuh Sepeda",
    description: "Mampu berdiri dengan satu kaki selama 2-3 detik dan mengayuh sepeda roda tiga.",
    orderIndex: 1,
  },
  {
    code: "MS:36-48:FM-01",
    ageRange: "36-48",
    ageStartMonths: 36,
    ageEndMonths: 48,
    domain: "fine_motor",
    title: "Menggunting Kertas & Menggambar Lingkaran",
    description:
      "Dapat memotong kertas lurus menggunakan gunting anak dan meniru gambar lingkaran.",
    orderIndex: 2,
  },
  {
    code: "MS:36-48:LG-01",
    ageRange: "36-48",
    ageStartMonths: 36,
    ageEndMonths: 48,
    domain: "language",
    title: "Bercerita Pengalaman Sederhana",
    description:
      "Bisa menceritakan kembali kejadian sederhana atau kegiatan yang baru saja dialami.",
    orderIndex: 3,
  },
  {
    code: "MS:36-48:SE-01",
    ageRange: "36-48",
    ageStartMonths: 36,
    ageEndMonths: 48,
    domain: "social_emotional",
    title: "Bermain Kooperatif & Mandiri Toilet",
    description:
      "Bermain bersama teman dengan aturan bergiliran dan mulai mandiri buang air di toilet.",
    orderIndex: 4,
  },

  // ── 48-60 Bulan (4-5 Tahun) ──
  {
    code: "MS:48-60:GM-01",
    ageRange: "48-60",
    ageStartMonths: 48,
    ageEndMonths: 60,
    domain: "gross_motor",
    title: "Berdiri Satu Kaki > 5 Detik & Melompati Rintangan",
    description: "Mampu melompat dengan satu kaki dan melompati rintangan kecil dengan seimbang.",
    orderIndex: 1,
  },
  {
    code: "MS:48-60:FM-01",
    ageRange: "48-60",
    ageStartMonths: 48,
    ageEndMonths: 60,
    domain: "fine_motor",
    title: "Menggambar Orang Lengkap",
    description:
      "Menggambar figur orang dengan minimal 3 bagian tubuh (kepala, badan, tangan/kaki).",
    orderIndex: 2,
  },
  {
    code: "MS:48-60:LG-01",
    ageRange: "48-60",
    ageStartMonths: 48,
    ageEndMonths: 60,
    domain: "language",
    title: "Tata Bahasa Jelas & Memahami Cerita",
    description: "Berbicara dengan kalimat lengkap yang mudah dipahami orang luar keluarga.",
    orderIndex: 3,
  },
  {
    code: "MS:48-60:SE-01",
    ageRange: "48-60",
    ageStartMonths: 48,
    ageEndMonths: 60,
    domain: "social_emotional",
    title: "Kemandirian Penuh & Mematuhi Aturan",
    description:
      "Mampu mengenakan dan mengancingkan pakaian sendiri serta bermain tertib dalam kelompok.",
    orderIndex: 4,
  },
];

console.log("Seeding developmental milestones...");
await db.transaction(async (tx) => {
  for (const m of MILESTONES_SEED_DATA) {
    await tx
      .insert(developmentalMilestones)
      .values(m)
      .onConflictDoNothing({ target: developmentalMilestones.code });
  }
});

console.log(`Seeded ${MILESTONES_SEED_DATA.length} developmental milestones.`);
process.exit(0);
