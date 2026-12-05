import type { KpspAge, MilestoneDomain } from "@golden-age/shared";
import { loadEnv } from "../../env";
import { createDb } from "../../lib/db";
import { kpspQuestions } from "../../lib/db/schema";

interface SeedKpspQuestion {
  ageMonths: KpspAge;
  questionNumber: number;
  domain: MilestoneDomain;
  questionText: string;
  instructionText: string | null;
}

function q(
  ageMonths: KpspAge,
  items: [MilestoneDomain, string, string | null][],
): SeedKpspQuestion[] {
  return items.map(([domain, questionText, instructionText], idx) => ({
    ageMonths,
    questionNumber: idx + 1,
    domain,
    questionText,
    instructionText,
  }));
}

export const KPSP_SEED_DATA: SeedKpspQuestion[] = [
  ...q(3, [
    [
      "fine_motor",
      "Saat bayi terlentang, apakah kedua lengan dan tungkainya bergerak dengan mudah secara simetris?",
      "Amati gerakan tangan dan kaki kanan-kiri saat bayi terjaga.",
    ],
    [
      "social_emotional",
      "Saat Anda menatap dan berbicara dengan lembut, apakah bayi menatap wajah Anda dan tersenyum?",
      "Berbicara tanpa menyentuh atau menggelitik bayi.",
    ],
    [
      "language",
      "Apakah bayi mengeluarkan suara-suara lembut seperti 'oo', 'aa', atau mengoceh saat diajak berinteraksi?",
      null,
    ],
    [
      "gross_motor",
      "Saat bayi tengkurap di permukaan rata, apakah ia dapat mengangkat kepalanya hingga membentuk sudut 45 derajat?",
      "Tengkurapkan bayi di alas datar yang nyaman.",
    ],
    [
      "gross_motor",
      "Apakah bayi mampu menahan kepalanya agar tetap tegak saat didudukkan dengan ditopang?",
      null,
    ],
    [
      "fine_motor",
      "Saat Anda menggoyangkan mainan warna cerah sekitar 15–20 cm di depan wajahnya, apakah matanya mengikuti gerakan ke kiri dan kanan?",
      "Gerakkan mainan perlahan membentuk setengah lingkaran.",
    ],
    [
      "fine_motor",
      "Saat mainan kecil diletakkan di telapak tangannya, apakah bayi dapat menggenggamnya selama beberapa detik?",
      null,
    ],
    [
      "language",
      "Apakah bayi menoleh atau bereaksi ketika mendengar suara lonceng atau tepukan tangan pelan dari samping telinga?",
      "Bunyikan suara pelan di luar pandangan bayi.",
    ],
    [
      "social_emotional",
      "Apakah bayi tampak tenang atau berhenti menangis sejenak saat mendengar suara ibu/ayah?",
      null,
    ],
    [
      "gross_motor",
      "Saat tengkurap, apakah bayi mampu menumpu sebagian berat dadanya dengan kedua lengan bawah?",
      null,
    ],
  ]),
  ...q(6, [
    [
      "gross_motor",
      "Saat bayi tengkurap, apakah ia sudah dapat mengangkat kepala dan dadanya sambil bertumpu pada kedua telapak tangan?",
      null,
    ],
    [
      "gross_motor",
      "Apakah bayi sudah dapat berguling dari posisi terlentang ke tengkurap atau sebaliknya?",
      "Tanya orang tua atau amati di atas matras.",
    ],
    [
      "fine_motor",
      "Apakah bayi dapat meraih dan menggenggam mainan yang diletakkan di hadapannya?",
      "Letakkan mainan warna cerah dalam jarak jangkauan bayi.",
    ],
    [
      "fine_motor",
      "Apakah bayi dapat memindahkan benda atau mainan dari satu tangan ke tangan lainnya?",
      null,
    ],
    [
      "fine_motor",
      "Saat melihat benda kecil (misal potongan camilan/kismis di meja), apakah bayi berusaha meraihnya dengan menyapu pakai jari-jari?",
      null,
    ],
    [
      "language",
      "Apakah bayi menoleh ke arah sumber suara ketika namanya dipanggil dari arah belakang atau samping?",
      null,
    ],
    [
      "language",
      "Apakah bayi sudah mulai mengoceh suku kata tunggal seperti 'ba', 'ma', atau 'da'?",
      null,
    ],
    ["social_emotional", "Apakah bayi tertawa keras saat diajak bercanda atau bermain?", null],
    [
      "gross_motor",
      "Saat didudukkan di lantai, apakah bayi dapat duduk dengan sedikit bantuan atau menopang diri dengan kedua tangannya?",
      null,
    ],
    [
      "social_emotional",
      "Apakah bayi menunjukkan ekspresi senang atau antusias ketika melihat ibu atau mainan favoritnya?",
      null,
    ],
  ]),
  ...q(9, [
    [
      "gross_motor",
      "Apakah bayi dapat duduk sendiri dengan seimbang tanpa ditopang selama minimal 60 detik?",
      "Dudukkan bayi di alas datar tanpa sandaran.",
    ],
    [
      "gross_motor",
      "Apakah bayi sudah dapat merangkak atau merayap maju untuk mengambil mainan yang berjarak sekitar 1 meter?",
      null,
    ],
    [
      "gross_motor",
      "Apakah bayi dapat berdiri sambil berpegangan pada tepi meja, sofa, atau kursi?",
      null,
    ],
    [
      "fine_motor",
      "Apakah bayi dapat mengambil benda kecil menggunakan ibu jari dan telunjuk (gerakan menjimpit)?",
      "Letakkan benda kecil aman di depan bayi dan amati cara mengambilnya.",
    ],
    [
      "fine_motor",
      "Apakah bayi suka membenturkan dua mainan yang dipegangnya di tangan kanan dan kiri?",
      null,
    ],
    [
      "language",
      "Apakah bayi mengulang gabungan suku kata seperti 'mama', 'papa', atau 'dada' meski belum bermakna spesifik?",
      null,
    ],
    [
      "language",
      "Apakah bayi menoleh atau berhenti sejenak saat mendengar kata 'tidak' atau 'jangan'?",
      null,
    ],
    [
      "social_emotional",
      "Apakah bayi mulai memahami permainan cilukba atau mencari mainan yang disembunyikan di balik kain?",
      "Tutup mainan dengan sapu tangan di depan bayi.",
    ],
    [
      "social_emotional",
      "Apakah bayi tampak malu atau cemas saat berdekatan dengan orang yang belum dikenal?",
      null,
    ],
    [
      "fine_motor",
      "Apakah bayi dapat memegang biskuit/makanan genggamnya sendiri dan memasukkannya ke mulut?",
      null,
    ],
  ]),
  ...q(12, [
    [
      "gross_motor",
      "Apakah anak dapat berdiri sendiri tanpa berpegangan selama minimal 2–5 detik?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak sudah dapat berjalan sambil berpegangan pada perabotan (rambatan) atau dituntun satu tangan?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat memasukkan kubus/benda kecil ke dalam wadah atau cangkir?",
      "Sediakan cangkir dan 2–3 benda kecil yang aman.",
    ],
    [
      "fine_motor",
      "Apakah anak dapat menjimpit benda kecil dengan ujung ibu jari dan telunjuk secara rapi?",
      null,
    ],
    [
      "language",
      "Apakah anak dapat mengucapkan minimal 1 kata bermakna (selain mama/papa secara acak), misalnya 'minum', 'mam', atau 'bola'?",
      null,
    ],
    [
      "language",
      "Apakah anak mengerti dan menuruti perintah sederhana dengan isyarat, seperti 'berikan bolanya ke ibu'?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak meniru gerakan sederhana seperti tepuk tangan atau melambaikan tangan (dadah)?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak menunjuk dengan jari telunjuk ke arah benda yang ia inginkan atau menarik perhatian Anda?",
      null,
    ],
    ["fine_motor", "Apakah anak mau minum dari cangkir atau gelas terbuka saat dipegangi?", null],
    [
      "gross_motor",
      "Dari posisi berdiri berpegangan, apakah anak dapat menurunkan tubuhnya untuk duduk tanpa terjatuh?",
      null,
    ],
  ]),
  ...q(15, [
    [
      "gross_motor",
      "Apakah anak sudah dapat berjalan sendiri tanpa berpegangan sepanjang beberapa langkah?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat membungkuk untuk mengambil mainan di lantai lalu berdiri kembali tanpa terjatuh?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat menumpuk minimal 2 balok/kubus tanpa terjatuh?",
      "Beri contoh menumpuk 2 balok terlebih dahulu.",
    ],
    [
      "fine_motor",
      "Saat diberi krayon dan kertas, apakah anak dapat membuat coretan spontan?",
      null,
    ],
    ["language", "Apakah anak mengucapkan minimal 2–3 kata bermakna dengan jelas?", null],
    [
      "language",
      "Apakah anak dapat menunjuk bagian tubuh atau benda yang akrab ketika ditanya?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak meniru kegiatan orang dewasa di rumah, seperti menyapu atau mengelap meja?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mau memeluk atau mendekat ke orang tua saat merasa lelah atau membutuhkan kenyamanan?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat memegang sendok dan mencoba menyuap makanan sendiri meski masih berantakan?",
      null,
    ],
    [
      "language",
      "Apakah anak mengerti perintah sederhana satu langkah tanpa bantuan gerakan tangan?",
      null,
    ],
  ]),
  ...q(18, [
    [
      "gross_motor",
      "Apakah anak dapat berjalan lancar tanpa sering terjatuh dan mulai berjalan mundur atau cepat?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat naik tangga atau undakan rendah dengan satu tangan dipegangi?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat menumpuk minimal 3–4 kubus menjadi menara kecil?", null],
    ["fine_motor", "Apakah anak dapat membalik halaman buku tebal (board book) sendiri?", null],
    [
      "language",
      "Apakah anak mampu mengucapkan minimal 6–10 kata bermakna secara konsisten?",
      null,
    ],
    [
      "language",
      "Apakah anak dapat menunjuk minimal 1–2 bagian tubuhnya sendiri (misal hidung, mata, atau tangan) saat diminta?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mau berbagi ketertarikan dengan menunjuk benda menarik dan menatap wajah Anda?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak sudah terbiasa minum dari gelas sendiri dengan dua tangan?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat menendang bola besar ke depan tanpa kehilangan keseimbangan?",
      null,
    ],
    ["language", "Apakah anak sering menirukan kata-kata baru yang baru saja didengarnya?", null],
  ]),
  ...q(21, [
    [
      "gross_motor",
      "Apakah anak dapat menendang bola ke depan tanpa harus berpegangan pada dinding atau orang lain?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat berjalan naik tangga sambil berpegangan pada pegangan tangga?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat menumpuk 4–5 balok tanpa terjatuh?", null],
    [
      "fine_motor",
      "Apakah anak mencoba meniru membuat garis lurus ke bawah dengan krayon setelah diberi contoh?",
      null,
    ],
    [
      "language",
      "Apakah anak mulai menggabungkan 2 kata sederhana, misalnya 'mau susu' atau 'mama pergi'?",
      null,
    ],
    [
      "language",
      "Apakah anak mampu menunjuk minimal 3 gambar benda atau hewan di buku ketika disebutkan namanya?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mulai menggunakan sendok untuk makan sendiri dengan tumpah yang minimal?",
      null,
    ],
    ["social_emotional", "Apakah anak menunjukkan minat bermain di dekat anak-anak lain?", null],
    [
      "gross_motor",
      "Apakah anak sudah dapat berlari pelan dengan koordinasi yang cukup stabil?",
      null,
    ],
    [
      "language",
      "Apakah anak mengerti perintah 2 langkah sederhana, misalnya 'ambil bola lalu taruh di kotak'?",
      null,
    ],
  ]),
  ...q(24, [
    [
      "gross_motor",
      "Apakah anak dapat naik dan turun tangga sendiri dengan kedua kaki melangkah satu per satu per anak tangga (berpegangan)?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat melompat kecil dengan kedua kaki terangkat bersamaan dari lantai?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat menumpuk 6 balok atau lebih secara vertikal?", null],
    ["fine_motor", "Apakah anak dapat membuka tutup botol atau toples kecil dengan memutar?", null],
    [
      "language",
      "Apakah anak berbicara menggunakan kalimat sederhana berisi 2–3 kata secara spontan?",
      null,
    ],
    ["language", "Apakah anak mampu menyebutkan minimal 4–6 nama gambar benda di buku?", null],
    [
      "social_emotional",
      "Apakah anak sudah dapat melepas pakaian sederhana (misalnya celana longgar atau kaus kaki) sendiri?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak meniru perilaku atau permainan pura-pura (misal menyuapi boneka)?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat melempar bola ke arah depan menggunakan tangan di atas bahu?",
      null,
    ],
    [
      "language",
      "Apakah sekitar separuh ucapan anak sudah dapat dipahami oleh orang dewasa di rumah?",
      null,
    ],
  ]),
  ...q(30, [
    ["gross_motor", "Apakah anak dapat melompat ke depan dengan kedua kaki bersamaan?", null],
    [
      "gross_motor",
      "Apakah anak dapat berdiri dengan satu kaki selama minimal 1 detik tanpa berpegangan?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat meniru membuat garis vertikal dan garis horizontal saat menggambar?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat menumpuk 8 kubus dengan rapi?", null],
    [
      "language",
      "Apakah anak mengetahui dan menyebut nama lengkap atau nama panggilannya sendiri?",
      null,
    ],
    [
      "language",
      "Apakah anak memahami kata sifat sederhana seperti 'besar–kecil' atau 'panas–dingin'?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mencuci dan mengeringkan tangannya sendiri dengan sedikit bantuan?",
      null,
    ],
    ["social_emotional", "Apakah anak mulai dapat menunggu giliran singkat saat bermain?", null],
    [
      "language",
      "Apakah anak sering bertanya menggunakan kata 'apa', 'siapa', atau 'di mana'?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat membuka halaman buku kertas satu per satu?", null],
  ]),
  ...q(36, [
    [
      "gross_motor",
      "Apakah anak dapat mengayuh sepeda roda tiga atau melangkah naik tangga bergantian kaki tanpa berpegangan?",
      null,
    ],
    ["gross_motor", "Apakah anak dapat berdiri di atas satu kaki selama 2–3 detik?", null],
    [
      "fine_motor",
      "Apakah anak dapat meniru menggambar lingkaran tertutup setelah melihat contoh?",
      "Gambarlah lingkaran besar lalu minta anak meniru.",
    ],
    [
      "fine_motor",
      "Apakah anak dapat memegang pensil atau krayon dengan posisi jari yang lebih mantap (bukan sekadar menggenggam penuh)?",
      null,
    ],
    [
      "language",
      "Apakah ucapan anak hampir seluruhnya (sekitar 75%) dapat dimengerti oleh orang di luar keluarga?",
      null,
    ],
    [
      "language",
      "Apakah anak dapat berbicara menggunakan kalimat 3–4 kata dan menyebut minimal 2 warna dasar?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat mengenakan kaus atau celana sendiri dengan sedikit bantuan?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mudah berpisah sementara dari orang tua saat di tempat bermain atau PAUD?",
      null,
    ],
    [
      "language",
      "Apakah anak mampu menyebutkan apa yang dilakukan dalam gambar (misal 'kucing makan' atau 'anak lari')?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat menangkap bola besar yang dilempar pelan ke arahnya dengan kedua lengan?",
      null,
    ],
  ]),
  ...q(42, [
    [
      "gross_motor",
      "Apakah anak dapat melompat dengan satu kaki (engklek) sebanyak 1–2 lompatan?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat berjalan mengikuti garis lurus di lantai sepanjang 2 meter tanpa banyak keluar jalur?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat meniru menggambar tanda silang (+) atau garis saling menyilang?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat menggunting kertas menjadi dua bagian dengan gunting anak yang tumpul?",
      null,
    ],
    ["language", "Apakah anak mampu menyebutkan minimal 3–4 warna dengan benar?", null],
    [
      "language",
      "Apakah anak memahami konsep perbandingan seperti 'lebih panjang' atau 'lebih berat'?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mau bermain bersama teman sebaya dalam permainan peran (misal dokter-dokteran)?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat menyikat gigi sendiri meski masih perlu diperiksa orang tua?",
      null,
    ],
    [
      "language",
      "Apakah anak dapat menceritakan kembali pengalaman sederhana yang baru dialaminya?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat memasang kancing baju berukuran besar sendiri?", null],
  ]),
  ...q(48, [
    ["gross_motor", "Apakah anak dapat berdiri dengan satu kaki selama minimal 5 detik?", null],
    [
      "gross_motor",
      "Apakah anak dapat melompat dengan satu kaki (engklek) ke depan sejauh beberapa langkah?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat menggambar manusia dengan minimal 3 bagian tubuh (kepala, badan, tangan/kaki)?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat meniru menggambar bentuk kotak atau segi empat?", null],
    [
      "language",
      "Apakah anak berbicara dengan kalimat lengkap yang jelas dan tata bahasa mudah dipahami?",
      null,
    ],
    [
      "language",
      "Apakah anak memahami konsep berlawanan (misal: 'api itu panas, es itu ...')?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat berpakaian lengkap sendiri tanpa bantuan berarti (kecuali mengikat tali sepatu)?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak mampu mengikuti aturan sederhana dalam permainan kelompok?",
      null,
    ],
    [
      "language",
      "Apakah anak mengetahui fungsi benda sehari-hari (misal: 'untuk apa sendok/payung?')?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat memantulkan dan menangkap bola besar dengan kedua tangan?",
      null,
    ],
  ]),
  ...q(54, [
    [
      "gross_motor",
      "Apakah anak dapat berdiri dengan satu kaki selama 6–8 detik secara bergantian kanan-kiri?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat melompati rintangan rendah (seperti bantal kecil) dengan kedua kaki bersamaan?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat menggambar orang dengan minimal 4–6 bagian tubuh lengkap?",
      null,
    ],
    ["fine_motor", "Apakah anak dapat menggunting mengikuti garis lurus dengan cukup rapi?", null],
    [
      "language",
      "Apakah anak dapat menghitung 1 sampai 10 benda secara berurutan dengan menunjuk satu per satu?",
      null,
    ],
    [
      "language",
      "Apakah anak mampu menjawab pertanyaan 'mengapa' dengan alasan logis sederhana?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat mengancingkan baju dan membuka resleting sendiri dengan lancar?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak menunjukkan rasa empati bila temannya sedih atau terjatuh?",
      null,
    ],
    [
      "language",
      "Apakah anak memahami kata posisi seperti 'di atas', 'di bawah', dan 'di belakang'?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak mulai dapat meniru menulis beberapa huruf besar atau namanya sendiri?",
      null,
    ],
  ]),
  ...q(60, [
    [
      "gross_motor",
      "Apakah anak dapat berdiri di satu kaki selama 10 detik atau berjalan berjinjit sejauh 3 meter tanpa terjatuh?",
      null,
    ],
    [
      "gross_motor",
      "Apakah anak dapat melompat-lompat berganti kaki (skipping) dengan ritme seimbang?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat meniru menggambar bentuk segitiga dengan sudut yang jelas?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat menggambar orang dengan minimal 6 bagian tubuh lengkap serta wajah?",
      null,
    ],
    ["language", "Apakah anak memahami dan menceritakan alur cerita singkat secara runtut?", null],
    [
      "language",
      "Apakah anak mengenal minimal 4 warna dan mampu membedakan pagi, siang, serta malam?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat ke toilet, membersihkan diri, dan mencuci tangan sendiri tanpa bantuan?",
      null,
    ],
    [
      "social_emotional",
      "Apakah anak dapat bekerja sama dengan teman dalam aturan permainan tanpa sering bertengkar?",
      null,
    ],
    [
      "language",
      "Apakah anak mampu menyebutkan nama jalan atau lingkungan tempat tinggalnya?",
      null,
    ],
    [
      "fine_motor",
      "Apakah anak dapat mewarnai gambar di dalam garis batas dengan cukup terkendali?",
      null,
    ],
  ]),
];

const db = createDb(loadEnv());

console.log("Seeding KPSP screening questions...");
await db.transaction(async (tx) => {
  for (const item of KPSP_SEED_DATA) {
    await tx
      .insert(kpspQuestions)
      .values(item)
      .onConflictDoNothing({
        target: [kpspQuestions.ageMonths, kpspQuestions.questionNumber],
      });
  }
});

console.log(`Seeded ${KPSP_SEED_DATA.length} KPSP questions across 14 age schedules.`);
process.exit(0);
