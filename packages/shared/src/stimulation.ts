import { z } from "zod";
import { type AgeRangeKey, type MilestoneDomain } from "./milestones";

export const stimulationSkills = [
  "serve_return",
  "co_regulation",
  "patience",
  "turn_taking",
  "focus",
  "emotion_regulation",
  "independence",
  "sensory",
  "transition",
  "communication",
] as const;
export type StimulationSkill = (typeof stimulationSkills)[number];

export interface StimulationSkillMeta {
  key: StimulationSkill;
  labelId: string;
  labelEn: string;
  concernId: string;
  concernEn: string;
  domain: MilestoneDomain;
  minAgeMonths: number;
}

export const STIMULATION_SKILL_META: Record<StimulationSkill, StimulationSkillMeta> = {
  serve_return: {
    key: "serve_return",
    labelId: "Interaksi Timbal Balik",
    labelEn: "Serve & Return",
    concernId: "Kurang kontak mata / respons bolak-balik",
    concernEn: "Low eye contact or back-and-forth play",
    domain: "language",
    minAgeMonths: 0,
  },
  co_regulation: {
    key: "co_regulation",
    labelId: "Tenang Bersama (Co-Regulation)",
    labelEn: "Co-Regulation",
    concernId: "Mudah rewel & butuh bantuan untuk tenang",
    concernEn: "Gets overwhelmed and needs help calming down",
    domain: "social_emotional",
    minAgeMonths: 0,
  },
  patience: {
    key: "patience",
    labelId: "Sabar & Menunggu",
    labelEn: "Patience & Waiting",
    concernId: "Tidak sabar / ingin serba langsung",
    concernEn: "Impatient or wants things immediately",
    domain: "social_emotional",
    minAgeMonths: 12,
  },
  turn_taking: {
    key: "turn_taking",
    labelId: "Menunggu Giliran",
    labelEn: "Turn-Taking",
    concernId: "Sulit berbagi atau menunggu giliran main",
    concernEn: "Struggles to take turns or share",
    domain: "social_emotional",
    minAgeMonths: 15,
  },
  focus: {
    key: "focus",
    labelId: "Fokus & Atensi",
    labelEn: "Focus & Attention",
    concernId: "Cepat bosan & mudah beralih perhatian",
    concernEn: "Gets bored quickly or shifts focus rapidly",
    domain: "fine_motor",
    minAgeMonths: 6,
  },
  emotion_regulation: {
    key: "emotion_regulation",
    labelId: "Regulasi Emosi",
    labelEn: "Emotion Regulation",
    concernId: "Mudah frustrasi, menangis, atau tantrum",
    concernEn: "Easily frustrated, upset, or tantrums",
    domain: "social_emotional",
    minAgeMonths: 12,
  },
  independence: {
    key: "independence",
    labelId: "Kemandirian & Urutan",
    labelEn: "Independence & Routines",
    concernId: "Selalu ingin dibantu hal sederhana",
    concernEn: "Relies on help for simple steps",
    domain: "fine_motor",
    minAgeMonths: 18,
  },
  sensory: {
    key: "sensory",
    labelId: "Sensorik & Gerak Tenang",
    labelEn: "Sensory & Grounding",
    concernId: "Gelisah, overstimulasi, atau kurang gerak",
    concernEn: "Restless, overstimulated, or needs movement",
    domain: "gross_motor",
    minAgeMonths: 0,
  },
  transition: {
    key: "transition",
    labelId: "Transisi Aktivitas",
    labelEn: "Smooth Transitions",
    concernId: "Marah saat diminta berhenti atau ganti aktivitas",
    concernEn: "Upset when switching or stopping activities",
    domain: "social_emotional",
    minAgeMonths: 12,
  },
  communication: {
    key: "communication",
    labelId: "Ekspresi & Komunikasi",
    labelEn: "Expression & Communication",
    concernId: "Lebih sering merengek/menunjuk daripada bicara",
    concernEn: "Whines or points instead of expressing needs",
    domain: "language",
    minAgeMonths: 6,
  },
};

export interface StimulationCheckinQuestion {
  code: string;
  minMonths: number;
  maxMonths: number;
  kind: "skill" | "biological" | "overstimulation";
  skill?: StimulationSkill;
  labelId: string;
  labelEn: string;
  hintId: string;
  hintEn: string;
}

export const STIMULATION_CHECKIN_QUESTIONS: StimulationCheckinQuestion[] = [
  // Biological & overstimulation baseline checks (all ages)
  {
    code: "bio_sleep",
    minMonths: 0,
    maxMonths: 72,
    kind: "biological",
    labelId: "Anak kurang tidur atau tampak lelah belakangan ini",
    labelEn: "Child has had poor sleep or seems overtired lately",
    hintId: "Kurang tidur sangat menurunkan kesabaran anak.",
    hintEn: "Poor sleep sharply lowers frustration tolerance.",
  },
  {
    code: "bio_screen",
    minMonths: 0,
    maxMonths: 72,
    kind: "overstimulation",
    skill: "sensory",
    labelId: "Paparan video cepat / TV / gadget lebih dari rekomendasi usia",
    labelEn: "Frequent fast-paced videos / TV / screen exposure",
    hintId: "Overstimulasi layar membuat anak cepat bosan saat aktivitas offline.",
    hintEn: "Fast screens make offline play feel slow and frustrating.",
  },
  // 0-12 months
  {
    code: "q_serve_return",
    minMonths: 0,
    maxMonths: 18,
    kind: "skill",
    skill: "serve_return",
    labelId: "Jarang merespons senyum/suara timbal balik saat diajak bermain",
    labelEn: "Rarely responds with back-and-forth smiles or sounds",
    hintId: "Fondasi komunikasi & regulasi emosi usia dini.",
    hintEn: "Foundation of early brain architecture and trust.",
  },
  {
    code: "q_co_reg",
    minMonths: 0,
    maxMonths: 24,
    kind: "skill",
    skill: "co_regulation",
    labelId: "Sering kewalahan/menangis lama saat lingkungan ramai",
    labelEn: "Gets overwhelmed easily in noisy or busy environments",
    hintId: "Bayi/batita butuh ditenangkan orang tua (co-regulation).",
    hintEn: "Young children rely on calm adult co-regulation.",
  },
  // 12+ months
  {
    code: "q_patience",
    minMonths: 12,
    maxMonths: 72,
    kind: "skill",
    skill: "patience",
    labelId: "Sangat sulit menunggu walau hanya 10–30 detik",
    labelEn: "Struggles to wait even 10–30 seconds",
    hintId: "Wajar masih belajar; dilatih lewat permainan singkat.",
    hintEn: "Normal to learn gradually via brief waiting games.",
  },
  {
    code: "q_transition",
    minMonths: 12,
    maxMonths: 72,
    kind: "skill",
    skill: "transition",
    labelId: "Sering menangis/marah saat aktivitas dihentikan (mandi/makan)",
    labelEn: "Often upset when asked to stop or switch activities",
    hintId: "Aba-aba timer 2 menit sangat membantu transisi.",
    hintEn: "A 2-minute countdown warning eases transitions.",
  },
  // 6+ months
  {
    code: "q_focus",
    minMonths: 6,
    maxMonths: 72,
    kind: "skill",
    skill: "focus",
    labelId: "Cepat bosan dan berpindah mainan dalam hitungan menit",
    labelEn: "Gets bored quickly and hops between toys",
    hintId: "Kurangi jumlah mainan terbuka sekaligus (rotasi mainan).",
    hintEn: "Reduce open toys at once (toy rotation helps focus).",
  },
  // 15+ months
  {
    code: "q_turn_taking",
    minMonths: 15,
    maxMonths: 72,
    kind: "skill",
    skill: "turn_taking",
    labelId: "Sulit bergiliran saat bermain bola/balok bersama",
    labelEn: "Struggles to take turns during simple shared play",
    hintId: "Mulai dari giliran sangat pendek (1–2 detik).",
    hintEn: "Start with very brief turns with a parent.",
  },
  // 12+ months
  {
    code: "q_emotion",
    minMonths: 12,
    maxMonths: 72,
    kind: "skill",
    skill: "emotion_regulation",
    labelId: "Mudah frustrasi, melempar benda, atau tantrum saat gagal",
    labelEn: "Easily frustrated or throws items when something fails",
    hintId: "Ajarkan nama emosi dan tarik napas bersama.",
    hintEn: "Name the feeling first, then breathe together.",
  },
  // 18+ months
  {
    code: "q_independence",
    minMonths: 18,
    maxMonths: 72,
    kind: "skill",
    skill: "independence",
    labelId: "Selalu meminta dibantu bahkan untuk langkah kecil",
    labelEn: "Asks for help even on very simple routine steps",
    hintId: "Berikan 2 pilihan terkontrol agar anak merasa mampu.",
    hintEn: "Offer 2 simple choices to build competence.",
  },
  // 6+ months
  {
    code: "q_communication",
    minMonths: 6,
    maxMonths: 72,
    kind: "skill",
    skill: "communication",
    labelId: "Lebih sering merengek/menarik tangan daripada memberi isyarat/kata",
    labelEn: "Whines or pulls hand instead of gesturing or using words",
    hintId: "Contohkan kata singkat dengan nada tenang.",
    hintEn: "Model one calm word or gesture before responding.",
  },
];

export interface StimulationMission {
  code: string;
  minMonths: number;
  maxMonths: number;
  ageRangeLabel: string;
  domain: MilestoneDomain;
  primarySkill: StimulationSkill;
  skillTags: StimulationSkill[];
  durationMinutes: number;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  materialsId: string;
  materialsEn: string;
  stepsId: string[];
  stepsEn: string[];
  coRegulationScriptId: string;
  coRegulationScriptEn: string;
  transitionTipId: string;
  transitionTipEn: string;
  whyItMattersId: string;
  whyItMattersEn: string;
}

export const STIMULATION_CATALOG: StimulationMission[] = [
  {
    code: "stim-sr-mirror",
    minMonths: 0,
    maxMonths: 18,
    ageRangeLabel: "0–18 bln",
    domain: "language",
    primarySkill: "serve_return",
    skillTags: ["serve_return", "communication", "co_regulation"],
    durationMinutes: 5,
    titleId: "Cermin Ekspresi & Tunggu Respons",
    titleEn: "Expression Mirror & Pause",
    summaryId: "Tiru ocehan atau senyum si kecil, lalu beri jeda 5 detik agar ia merespons balik.",
    summaryEn: "Mirror your baby's coos or smiles, then pause 5 seconds for their turn.",
    materialsId: "Tanpa alat (cukup wajah & suara orang tua)",
    materialsEn: "No props (just your calm face and voice)",
    stepsId: [
      "Posisikan wajah sejajar dengan mata anak.",
      "Saat anak bersuara atau tersenyum, balas dengan ekspresi hangat dan kata pendek.",
      "Berhenti sejenak 5 detik (memberi ruang anak 'menjawab').",
      "Ulangi 4–5 putaran sesuai kenyamanan anak.",
    ],
    stepsEn: [
      "Position your face at eye level with your child.",
      "Respond warmly to every sound, gaze, or smile.",
      "Pause for 5 seconds so your child has room to 'reply'.",
      "Repeat 4–5 rounds while your child stays engaged.",
    ],
    coRegulationScriptId: "“Wah, kamu senang ya! Ibu/Ayah dengerin kamu.”",
    coRegulationScriptEn: "“Oh, you’re smiling! I see you and I’m listening.”",
    transitionTipId: "Tutup dengan pelukan lembut dan ucapan: “Mainnya selesai, sekarang istirahat yuk.”",
    transitionTipEn: "Close with a soft cuddle: “All done playing, time for a quiet break.”",
    whyItMattersId: "Interaksi Serve & Return membangun koneksi saraf komunikasi dan rasa aman sejak bayi.",
    whyItMattersEn: "Serve & Return builds foundational brain pathways for trust and communication.",
  },
  {
    code: "stim-coreg-breath",
    minMonths: 0,
    maxMonths: 24,
    ageRangeLabel: "0–24 bln",
    domain: "social_emotional",
    primarySkill: "co_regulation",
    skillTags: ["co_regulation", "sensory"],
    durationMinutes: 5,
    titleId: "Pelukan Ritmik & Suara Tenang",
    titleEn: "Rhythmic Hold & Calm Voice",
    summaryId: "Bantu sistem saraf anak kembali tenang lewat napas lambat dan tepukan berpola.",
    summaryEn: "Help settle your child's nervous system through slow breathing and rhythmic pats.",
    materialsId: "Ruangan redup/tenang, bantal atau gendongan",
    materialsEn: "Quiet dimly-lit corner, cushion or carrier",
    stepsId: [
      "Jauhkan sumber suara keras atau layar TV.",
      "Peluk anak dengan mantap dan hembuskan napas panjang yang terdengar lembut.",
      "Tepuk punggung anak pelan dengan irama stabil (1 tepuk per detik).",
      "Tunggu sampai bahu dan napas anak melambat.",
    ],
    stepsEn: [
      "Turn off loud sounds or screens nearby.",
      "Hold your child steadily and exhale slowly with a soft sigh.",
      "Gently pat their back in a slow, steady rhythm (1 pat per second).",
      "Stay quiet until their breathing and shoulders soften.",
    ],
    coRegulationScriptId: "“Tidak apa-apa, kita pelan-pelan ya. Ibu/Ayah di sini.”",
    coRegulationScriptEn: "“It’s okay, we’re going slow. I’m right here with you.”",
    transitionTipId: "Jangan langsung beri instruksi baru; beri 1–2 menit tenang sebelum beraktivitas.",
    transitionTipEn: "Give 1–2 calm minutes before introducing any new instruction.",
    whyItMattersId: "Anak usia dini belum bisa menenangkan diri sendiri; ketenangan orang tua menjadi 'jangkar' otak anak.",
    whyItMattersEn: "Young children borrow their caregiver's calm to regulate stress.",
  },
  {
    code: "stim-inf-tummy",
    minMonths: 0,
    maxMonths: 6,
    ageRangeLabel: "0–6 bln",
    domain: "gross_motor",
    primarySkill: "sensory",
    skillTags: ["sensory", "serve_return", "co_regulation"],
    durationMinutes: 3,
    titleId: "Tummy Time Singkat & Tatap Mata",
    titleEn: "Short Tummy Time & Eye Contact",
    summaryId: "Tengkurapkan bayi sebentar di atas dada orang tua atau alas datar sambil menatap dan menyapa lembut.",
    summaryEn: "Briefly place baby on your chest or a firm mat while greeting them calmly at eye level.",
    materialsId: "Dada orang tua atau alas datar empuk tipis",
    materialsEn: "Parent's chest or a firm thin play mat",
    stepsId: [
      "Pastikan bayi sudah tidak mengantuk berat atau baru selesai menyusu (tunggu 20–30 menit).",
      "Tengkurapkan bayi 1–2 menit di dada Anda atau alas datar sambil wajah Anda sejajar di depannya.",
      "Sapa dengan suara pelan dan senyuman hangat.",
      "Jika bayi mulai rewel, segera peluk dan lanjutkan di lain waktu.",
    ],
    stepsEn: [
      "Choose an alert, fed moment (wait 20–30 min after feeding).",
      "Place baby on their tummy for 1–2 minutes at your eye level.",
      "Speak softly and smile warmly.",
      "If baby fusses, pick them up calmly and try again later.",
    ],
    coRegulationScriptId: "“Kuat sekali ya mengangkat kepala. Ibu/Ayah di depan kamu nih.”",
    coRegulationScriptEn: "“So strong lifting your head! I’m right here in front of you.”",
    transitionTipId: "Gendong perlahan sambil berkata: “Sudah selesai tummy time-nya, sekarang santai ya.”",
    transitionTipEn: "Lift gently saying: “All done with tummy time, let’s cuddle now.”",
    whyItMattersId: "Menguatkan otot leher/bahu sekaligus memberi stimulasi visual dan rasa aman pada bayi baru lahir.",
    whyItMattersEn: "Strengthens neck/shoulder muscles while building visual focus and bonding.",
  },
  {
    code: "stim-inf-track",
    minMonths: 0,
    maxMonths: 9,
    ageRangeLabel: "0–9 bln",
    domain: "fine_motor",
    primarySkill: "focus",
    skillTags: ["focus", "sensory", "serve_return"],
    durationMinutes: 4,
    titleId: "Lacak Wajah / Kain Kontras Pelan",
    titleEn: "Slow Face or Cloth Tracking",
    summaryId: "Gerakkan wajah Anda atau kain lembut perlahan ke kiri-kanan agar mata bayi belajar fokus tenang.",
    summaryEn: "Move your face or a soft cloth slowly side to side so baby practices calm visual tracking.",
    materialsId: "Tanpa alat atau 1 kain bersih kontras lembut",
    materialsEn: "No props or 1 soft contrasting cloth",
    stepsId: [
      "Gendong atau baringkan bayi telentang di tempat terang lembut.",
      "Tampilkan wajah Anda atau kain berjarak sekitar 20–30 cm dari mata bayi.",
      "Gerakkan sangat perlahan ke kiri lalu ke kanan mengikuti kecepatan mata bayi.",
      "Beri jeda diam beberapa detik di tengah agar mata tidak lelah.",
    ],
    stepsEn: [
      "Hold or lay baby on their back in soft light.",
      "Keep your face or a cloth about 20–30 cm from baby's eyes.",
      "Move very slowly left and right at baby's pace.",
      "Pause in the center so baby's eyes can rest.",
    ],
    coRegulationScriptId: "“Lihat pelan-pelan ke kiri… lalu ke kanan… iya pintar sekali.”",
    coRegulationScriptEn: "“Slowly to the left… and to the right… wonderful watching.”",
    transitionTipId: "Simpan kain perlahan sambil tersenyum agar transisi tetap tenang.",
    transitionTipEn: "Lower the cloth slowly with a calm smile to finish.",
    whyItMattersId: "Melatih fokus visual awal tanpa overstimulasi layar berkedip.",
    whyItMattersEn: "Builds early visual attention gently without flashing screen overstimulation.",
  },
  {
    code: "stim-inf-touch",
    minMonths: 0,
    maxMonths: 12,
    ageRangeLabel: "0–12 bln",
    domain: "social_emotional",
    primarySkill: "co_regulation",
    skillTags: ["co_regulation", "sensory", "communication"],
    durationMinutes: 5,
    titleId: "Sentuh Lembut & Sebut Nama Tubuh",
    titleEn: "Gentle Touch & Body Naming",
    summaryId: "Usap tangan dan kaki bayi dengan tenang sambil menyebutkan nama bagian tubuh dengan suara lembut.",
    summaryEn: "Gently stroke baby's hands and feet while softly naming each part.",
    materialsId: "Tangan hangat orang tua (opsional lotion bayi)",
    materialsEn: "Parent's warm hands (optional baby lotion)",
    stepsId: [
      "Pastikan tangan Anda hangat dan suasana ruangan tenang.",
      "Usap lembut telapak kaki lalu lengan bayi dengan tekanan ringan yang nyaman.",
      "Sebutkan perlahan: “Ini kaki kecil… ini tangan hangat.”",
      "Amati ekspresi bayi; jika bayi rileks, lanjutkan 2–3 menit.",
    ],
    stepsEn: [
      "Warm your hands in a quiet room.",
      "Gently stroke baby's feet and arms with light, steady touch.",
      "Name slowly: “Little foot… warm hand.”",
      "Watch baby's cues and keep going only while relaxed.",
    ],
    coRegulationScriptId: "“Nyaman ya diusap pelan-pelan. Ibu/Ayah sayang kamu.”",
    coRegulationScriptEn: "“Soft and gentle touch. You are safe and loved.”",
    transitionTipId: "Tutup dengan selimut tipis atau pelukan hangat sebelum tidur.",
    transitionTipEn: "Close with a soft blanket or calm hold before resting.",
    whyItMattersId: "Sentuhan terprediksi menenangkan sistem saraf bayi dan membangun bahasa reseptif dini.",
    whyItMattersEn: "Predictable gentle touch soothes baby's nervous system and supports early listening.",
  },
  {
    code: "stim-inf-peekaboo",
    minMonths: 4,
    maxMonths: 18,
    ageRangeLabel: "4–18 bln",
    domain: "social_emotional",
    primarySkill: "serve_return",
    skillTags: ["serve_return", "patience", "co_regulation"],
    durationMinutes: 4,
    titleId: "Cilukba Singkat & Jeda Senyum",
    titleEn: "Gentle Peekaboo & Pause",
    summaryId: "Tutup wajah sebentar 1–2 detik dengan kain tipis/tangan, lalu buka sambil tersenyum hangat.",
    summaryEn: "Hide your face briefly for 1–2 seconds, then reappear with a warm smile.",
    materialsId: "Tangan orang tua atau saputangan tipis bersih",
    materialsEn: "Parent's hands or a clean light scarf",
    stepsId: [
      "Posisikan wajah di depan bayi yang sedang ceria.",
      "Tutup wajah perlahan 1–2 detik: “Mana Ibu/Ayah…?”",
      "Buka dengan suara ceria namun tidak mengagetkan: “Cilukba!”",
      "Berhenti sejenak menunggu tawa atau respons bayi sebelum mengulang.",
    ],
    stepsEn: [
      "Face your alert, happy baby.",
      "Cover your face slowly for 1–2 seconds: “Where am I…?”",
      "Reveal softly without startling: “Peekaboo!”",
      "Pause to enjoy baby's reaction before repeating.",
    ],
    coRegulationScriptId: "“Ibu selalu kembali ya. Cilukba!”",
    coRegulationScriptEn: "“I always come right back. Peekaboo!”",
    transitionTipId: "Ucapkan “Satu kali cilukba terakhir ya” sebelum berhenti.",
    transitionTipEn: "Say “One last peekaboo!” before finishing.",
    whyItMattersId: "Mengajarkan ketetapan objek (object permanence) dan rasa percaya menunggu sejenak.",
    whyItMattersEn: "Builds object permanence and early trust in brief waiting.",
  },
  {
    code: "stim-sen-quiet-box",
    minMonths: 6,
    maxMonths: 36,
    ageRangeLabel: "6–36 bln",
    domain: "gross_motor",
    primarySkill: "sensory",
    skillTags: ["sensory", "focus"],
    durationMinutes: 8,
    titleId: "Rotasi 3 Benda Sensorik (Detoks Overstimulasi)",
    titleEn: "3-Object Sensory Basket (Overstimulation Reset)",
    summaryId: "Simpan mainan berbunyi/berkedip, sajikan hanya 3 benda rumah tangga bertekstur alami.",
    summaryEn: "Put away flashing toys and offer just 3 calm household textures.",
    materialsId: "Kain katun lembut, sendok kayu, cangkir plastik",
    materialsEn: "Soft cloth, wooden spoon, plastic cup",
    stepsId: [
      "Kosongkan area bermain dari mainan lain agar visual lebih tenang.",
      "Letakkan 3 benda bertekstur berbeda di dalam keranjang.",
      "Biarkan anak mengeksplorasi tanpa diarahkan atau diburu-buru.",
      "Dampingi sambil menyebutkan tekstur (“halus”, “keras”, “ringan”).",
    ],
    stepsEn: [
      "Clear extra toys out of sight for a calmer visual field.",
      "Place 3 differently textured objects in a small basket.",
      "Let your child explore freely without rushing them.",
      "Narrate calmly (“soft”, “smooth”, “light”).",
    ],
    coRegulationScriptId: "“Coba pegang pelan-pelan ya, rasanya halus ya.”",
    coRegulationScriptEn: "“Feel it gently—it’s soft and smooth.”",
    transitionTipId: "Saat waktu habis, bunyikan bel/tepuk 2 kali lalu simpan benda satu per satu bersama.",
    transitionTipEn: "When time is up, clap twice gently and put the 3 items back together.",
    whyItMattersId: "Lingkungan minim distraksi memanjangkan fokus alami dan menurunkan gelisah akibat overstimulasi.",
    whyItMattersEn: "Less visual clutter lengthens natural focus and reduces overstimulation.",
  },
  {
    code: "stim-pat-123",
    minMonths: 12,
    maxMonths: 60,
    ageRangeLabel: "12–60 bln",
    domain: "social_emotional",
    primarySkill: "patience",
    skillTags: ["patience", "emotion_regulation"],
    durationMinutes: 5,
    titleId: "Hitung 1-2-3 Sebelum Mulai",
    titleEn: "Count 1-2-3 Before Go",
    summaryId: "Latih kontrol impuls dengan jeda singkat sebelum meniup gelembung atau membuka wadah.",
    summaryEn: "Practice impulse control with a tiny playful pause before starting an action.",
    materialsId: "Gelembung sabun atau bola ringan atau stoples tertutup",
    materialsEn: "Bubble wand, soft ball, or closed container",
    stepsId: [
      "Pegang benda yang disukai anak dan ajak melakukan kontak mata.",
      "Ucapkan “Siap... satu... dua... tiga... mulai!” dengan tempo lambat.",
      "Berikan/tiup segera begitu angka 3 selesai agar anak merasakan sukses menunggu.",
      "Bertahap tambah jeda 1–2 detik setelah beberapa hari.",
    ],
    stepsEn: [
      "Hold the fun item and invite brief eye contact.",
      "Say “Ready... one... two... three... go!” slowly.",
      "Release immediately after three so waiting feels rewarding.",
      "Gradually stretch the pause by 1–2 seconds over days.",
    ],
    coRegulationScriptId: "“Pintar nunggu! Sebentar lagi giliran mulai, satu… dua… tiga!”",
    coRegulationScriptEn: "“Great waiting! Almost time to go—one… two… three!”",
    transitionTipId: "Ucapkan “Ini tiupan/lemparan terakhir ya” sebelum berhenti.",
    transitionTipEn: "Give a clear cue: “This is our very last one!” before stopping.",
    whyItMattersId: "Melatih korteks prefrontal menahan dorongan seketika (inhibitory control) dalam suasana menyenangkan.",
    whyItMattersEn: "Playful pauses train inhibitory control without creating shame or stress.",
  },
  {
    code: "stim-turn-tower",
    minMonths: 15,
    maxMonths: 60,
    ageRangeLabel: "15–60 bln",
    domain: "social_emotional",
    primarySkill: "turn_taking",
    skillTags: ["turn_taking", "patience", "focus"],
    durationMinutes: 8,
    titleId: "Menara Balok Bergiliran",
    titleEn: "Turn-Taking Block Tower",
    summaryId: "Susun menara bersama secara bergantian: satu balok orang tua, satu balok anak.",
    summaryEn: "Build a tower together taking short turns: one block parent, one block child.",
    materialsId: "6–10 balok kayu atau gelas plastik bertumpuk",
    materialsEn: "6–10 wooden blocks or stacking cups",
    stepsId: [
      "Letakkan balok di antara Anda dan anak.",
      "Pasang 1 balok sambil berkata “Giliran Ibu/Ayah.”",
      "Serahkan 1 balok ke anak: “Sekarang giliran kamu.”",
      "Jika menara jatuh, tertawa santai dan bangun lagi (latih hadapi frustrasi).",
    ],
    stepsEn: [
      "Place blocks between you and your child.",
      "Stack 1 block saying “My turn.”",
      "Hand 1 block saying “Now your turn.”",
      "If it tumbles, laugh calmly and rebuild together.",
    ],
    coRegulationScriptId: "“Yah jatuh, tidak apa-apa! Kita coba pelan-pelan lagi yuk.”",
    coRegulationScriptEn: "“Oops, it fell! That’s okay—let’s try again together.”",
    transitionTipId: "Sisa 2 balok terakhir, katakan: “2 balok lagi lalu kita tos & rapikan.”",
    transitionTipEn: "At 2 blocks left, say: “Two more blocks, then high-five and tidy up.”",
    whyItMattersId: "Mengajarkan ritme sosial bergiliran sekaligus toleransi saat hasil tidak sesuai harapan.",
    whyItMattersEn: "Builds social turn-taking and resilience when a tower falls.",
  },
  {
    code: "stim-foc-sort",
    minMonths: 12,
    maxMonths: 60,
    ageRangeLabel: "12–60 bln",
    domain: "fine_motor",
    primarySkill: "focus",
    skillTags: ["focus", "independence"],
    durationMinutes: 10,
    titleId: "Sortir Sendok & Gelas / Warna",
    titleEn: "Simple Kitchen Sorting",
    summaryId: "Pisahkan 2 jenis benda rumah tangga ke 2 wadah untuk melatih konsentrasi bertahap.",
    summaryEn: "Sort 2 kinds of safe household items into 2 bowls to build sustained attention.",
    materialsId: "2 mangkuk + 6–10 benda aman (sendok besar/kecil atau tutup botol besar)",
    materialsEn: "2 bowls + 6–10 safe items (big/small spoons or large lids)",
    stepsId: [
      "Tunjukkan contoh memasukkan 1 benda ke masing-masing mangkuk.",
      "Minta anak mencoba memasukkan sisanya satu per satu.",
      "Hindari mengoreksi cepat; biarkan anak menyadari dan mencoba lagi.",
      "Apresiasi usahanya, bukan hanya hasil benar/salah.",
    ],
    stepsEn: [
      "Demonstrate sorting 1 item into each bowl.",
      "Invite your child to place the rest one by one.",
      "Pause before correcting so your child self-checks.",
      "Praise the effort (“You stayed so focused!”).",
    ],
    coRegulationScriptId: "“Wah kamu coba masukin pelan-pelan, keren sekali usahanya.”",
    coRegulationScriptEn: "“You’re concentrating so carefully—great effort!”",
    transitionTipId: "Saat tersisa 2 benda, ingatkan “Tinggal dua lagi lalu selesai!”",
    transitionTipEn: "With 2 items left, say: “Just two left, then all done!”",
    whyItMattersId: "Tugas dengan titik awal dan akhir yang jelas memperpanjang rentang atensi (working memory).",
    whyItMattersEn: "Clear start-to-finish tasks lengthen attention span and working memory.",
  },
  {
    code: "stim-emo-bubble",
    minMonths: 18,
    maxMonths: 72,
    ageRangeLabel: "18–60+ bln",
    domain: "social_emotional",
    primarySkill: "emotion_regulation",
    skillTags: ["emotion_regulation", "co_regulation", "patience"],
    durationMinutes: 5,
    titleId: "Tiup Tisu / Napas Bunga",
    titleEn: "Tissue Blow / Flower Breath",
    summaryId: "Ajari anak cara mengeluarkan napas panjang saat emosi mulai naik melalui permainan.",
    summaryEn: "Teach long calming exhales through play while the child is already calm.",
    materialsId: "1 lembar tisu atau kincir kertas",
    materialsEn: "1 light tissue or pinwheel",
    stepsId: [
      "Latih saat anak sedang TENANG (bukan di puncak tantrum).",
      "Tarik napas seperti mencium bunga (“hhmmm”), lalu tiup tisu pelan (“fuuuuh”).",
      "Ajak anak memperhatikan tisu bergerak pelan saat tiupan panjang.",
      "Ulangi 3 kali dan beri nama: “Ini napas tenang.”",
    ],
    stepsEn: [
      "Practice while your child is CALM (not mid-tantrum).",
      "Breathe in like smelling a flower, blow out gently to move the tissue.",
      "Notice together how slow breaths keep the tissue dancing.",
      "Repeat 3 times and name it: “Our calm breath.”",
    ],
    coRegulationScriptId: "“Kamu kelihatan kesal ya. Yuk kita tiup pelan bareng-bareng dulu.”",
    coRegulationScriptEn: "“You look frustrated. Let’s take a slow blow together first.”",
    transitionTipId: "Simpan tisu di 'pojok tenang' agar mudah dipakai saat anak mulai kesal.",
    transitionTipEn: "Keep a tissue nearby as a visual reminder for calm-down moments.",
    whyItMattersId: "Keterampilan regulasi emosi harus dilatih saat tenang agar otak mudah memanggilnya saat kesal.",
    whyItMattersEn: "Emotional tools only work in hard moments when practiced during calm times.",
  },
  {
    code: "stim-trans-timer",
    minMonths: 12,
    maxMonths: 72,
    ageRangeLabel: "12–60+ bln",
    domain: "social_emotional",
    primarySkill: "transition",
    skillTags: ["transition", "patience", "independence"],
    durationMinutes: 6,
    titleId: "Latihan Transisi Timer 2 Menit",
    titleEn: "2-Minute Transition Practice",
    summaryId: "Gunakan timer visual/suara untuk memberi aba-aba sebelum berhenti bermain.",
    summaryEn: "Use a gentle timer cue to prepare your child before ending play.",
    materialsId: "Timer HP / jam pasir mainan",
    materialsEn: "Phone timer or simple sand timer",
    stepsId: [
      "Sebelum bermain, katakan: “Kita main sampai bunyi ‘ting’ ya.”",
      "Saat sisa 1 menit, beri aba-aba: “Sebentar lagi selesai, pilih 1 mainan terakhir.”",
      "Saat timer berbunyi, katakan dengan hangat namun tegas: “Waktunya habis, kita ucapkan dadah ke mainan.”",
      "Ajak anak melangkah ke aktivitas berikutnya (cuci tangan/makan/peluk).",
    ],
    stepsEn: [
      "Before starting, agree: “We play until the chime rings.”",
      "At 1 minute left, warn gently: “Almost done—pick one last turn.”",
      "When it chimes, say warmly and firmly: “All done! Let’s say bye-bye.”",
      "Guide immediately to the next routine step.",
    ],
    coRegulationScriptId: "“Ibu tahu masih seru. Kita dadah dulu ya, nanti lanjut lagi.”",
    coRegulationScriptEn: "“I know it’s still fun. Let’s wave bye for now—we’ll play again.”",
    transitionTipId: "Konsistensi adalah kunci: saat timer bunyi, jangan tawar-menawar berkali-kali.",
    transitionTipEn: "Stay warm and consistent once the timer chimes.",
    whyItMattersId: "Memberi prediksi membantu otak anak melepaskan aktivitas tanpa merasa direnggut mendadak.",
    whyItMattersEn: "Predictable warnings dramatically lower transition tantrums.",
  },
  {
    code: "stim-ind-choice",
    minMonths: 18,
    maxMonths: 72,
    ageRangeLabel: "18–60+ bln",
    domain: "fine_motor",
    primarySkill: "independence",
    skillTags: ["independence", "patience", "communication"],
    durationMinutes: 5,
    titleId: "2 Pilihan Terkontrol & Rapikan 3 Benda",
    titleEn: "2 Controlled Choices & Tidy 3 Items",
    summaryId: "Latih kemandirian tanpa drama dengan memberi 2 pilihan yang sama-sama Anda setujui.",
    summaryEn: "Build autonomy without power struggles using 2 parent-approved choices.",
    materialsId: "2 pakaian/cangkir atau 3 mainan di lantai",
    materialsEn: "2 shirts/cups or 3 toys on the floor",
    stepsId: [
      "Daripada bertanya terbuka (“Mau apa?”), beri 2 pilihan: “Mau rapikan bola dulu atau balok dulu?”",
      "Tunggu anak memilih dan kerjakan bersama 1 benda pertama.",
      "Biarkan anak menaruh 2 benda berikutnya sendiri.",
      "Berikan pelukan/tos setelah selesai.",
    ],
    stepsEn: [
      "Offer 2 simple choices: “Pick up the ball first or the blocks first?”",
      "Let your child choose and model the first item.",
      "Let them put away the next 2 items independently.",
      "Celebrate completion with a high-five.",
    ],
    coRegulationScriptId: "“Kamu yang pilih duluan ya, Ibu/Ayah bantu pegang keranjangnya.”",
    coRegulationScriptEn: "“You decide which goes first—I’ll hold the basket.”",
    transitionTipId: "Buat jadi tantangan ringan: “Yuk simpan sebelum lagu selesai!”",
    transitionTipEn: "Turn tidying into a light game: “Let’s finish before the song ends!”",
    whyItMattersId: "Rasa punya kendali kecil (autonomy) mengurangi penolakan dan melatih tanggung jawab.",
    whyItMattersEn: "Healthy small choices lower defiance and build executive planning.",
  },
  {
    code: "stim-comm-calm-word",
    minMonths: 12,
    maxMonths: 60,
    ageRangeLabel: "12–60 bln",
    domain: "language",
    primarySkill: "communication",
    skillTags: ["communication", "patience", "emotion_regulation"],
    durationMinutes: 6,
    titleId: "Minta dengan Kata/Tunjuk Tenang",
    titleEn: "Ask Calmly with a Word or Gesture",
    summaryId: "Bantu anak mengganti rengekan dengan 1 kata/isyarat sederhana seperti “mau”, “bantu”, atau “tunggu”.",
    summaryEn: "Help replace whining with one simple word or gesture like “help”, “more”, or “please”.",
    materialsId: "Camilan favorit dalam wadah bening yang agak rapat",
    materialsEn: "Favorite snack in a clear slightly tight container",
    stepsId: [
      "Saat anak menarik tangan atau merengek, berlutut agar sejajar mata.",
      "Contohkan kata pendek dengan lembut: “Bantu, Ibu” atau “Mau lagi.”",
      "Beri jeda 3 detik; sekecil apa pun usaha anak (suara/tunjuk tenang), langsung apresiasi dan bantu.",
      "Ulangi kata tersebut saat memberikan benda.",
    ],
    stepsEn: [
      "When your child whines or pulls, kneel to eye level.",
      "Model one calm word: “Help, please” or “More.”",
      "Pause 3 seconds and respond to any calm effort (word, sound, or point).",
      "Repeat the word warmly as you hand it over.",
    ],
    coRegulationScriptId: "“Ibu dengerin. Boleh bilang pelan: ‘Bantu’? Yuk sama-sama.”",
    coRegulationScriptEn: "“I’m listening. Can we try calmly: ‘Help’? I’ll help you.”",
    transitionTipId: "Hindari menahan benda terlalu lama agar anak tidak frustrasi.",
    transitionTipEn: "Keep pauses brief so communication stays encouraging.",
    whyItMattersId: "Anak yang punya kata untuk meminta merasa lebih aman sehingga tantrum dan tidak sabar berkurang.",
    whyItMattersEn: "Functional communication dramatically reduces frustration-driven behavior.",
  },
  {
    code: "stim-sen-walk",
    minMonths: 18,
    maxMonths: 72,
    ageRangeLabel: "18–60+ bln",
    domain: "gross_motor",
    primarySkill: "sensory",
    skillTags: ["sensory", "focus", "patience"],
    durationMinutes: 8,
    titleId: "Jalan Pelan di Garis & Beku (Freeze)",
    titleEn: "Slow Line Walk & Freeze",
    summaryId: "Salurkan energi gelisah lewat jalan seimbang lalu berhenti diam saat mendengar aba-aba.",
    summaryEn: "Channel restless energy into balance walking and joyful stop-and-freeze cues.",
    materialsId: "Lakban kertas di lantai atau garis ubin",
    materialsEn: "Painter's tape or existing floor tile line",
    stepsId: [
      "Minta anak berjalan pelan mengikuti garis ubin/lakban.",
      "Serukan “Beku!” — berhenti bersama selama 3 detik.",
      "Lanjutkan “Jalan pelan lagi!” selama 3–4 putaran.",
      "Akhiri dengan tarik napas bersama di ujung garis.",
    ],
    stepsEn: [
      "Walk slowly together along a tile line or tape.",
      "Call “Freeze!” and hold still together for 3 seconds.",
      "Resume walking slowly for 3–4 fun rounds.",
      "Finish with a calm deep breath at the end of the line.",
    ],
    coRegulationScriptId: "“Satu… dua… BEKU! Hebat sekali badan kamu bisa berhenti tenang.”",
    coRegulationScriptEn: "“One… two… FREEZE! Awesome job stopping your body calmly.”",
    transitionTipId: "Arahkan putaran terakhir langsung menuju meja makan atau kamar mandi.",
    transitionTipEn: "Aim the final line walk right toward the next routine room.",
    whyItMattersId: "Permainan gerak + berhenti melatih kontrol tubuh & fokus (motor-executive link).",
    whyItMattersEn: "Stop-and-go movement games strongly train self-control and focus.",
  },
  {
    code: "stim-foc-story",
    minMonths: 6,
    maxMonths: 72,
    ageRangeLabel: "6–60+ bln",
    domain: "language",
    primarySkill: "focus",
    skillTags: ["focus", "serve_return", "communication", "co_regulation"],
    durationMinutes: 8,
    titleId: "Cerita 2 Menit Tanpa Buru-Buru",
    titleEn: "Unhurried 2-Minute Book Time",
    summaryId: "Amati satu halaman buku bergambar bersama dan ikuti benda apa yang anak tunjuk.",
    summaryEn: "Slow down on one picture page together and talk about whatever your child notices.",
    materialsId: "1 buku bergambar sederhana",
    materialsEn: "1 simple picture book",
    stepsId: [
      "Duduk berdampingan tanpa layar HP di sekitar.",
      "Buka 1 halaman — tidak harus selesai membaca seluruh buku.",
      "Ikuti arah pandang/telunjuk anak, lalu beri 1 pertanyaan pendek (“Kucingnya warna apa ya?”).",
      "Tunggu respons anak dengan sabar.",
    ],
    stepsEn: [
      "Sit side by side with phones put away.",
      "Stay on 1 page—no need to finish the whole book.",
      "Follow what your child points to and ask one light question.",
      "Wait patiently for their reaction.",
    ],
    coRegulationScriptId: "“Wah kamu lihat yang itu ya! Ceritain ke Ibu/Ayah yuk.”",
    coRegulationScriptEn: "“Oh, you spotted that! Let’s look closely together.”",
    transitionTipId: "Tutup buku bersama sambil berkata: “Sampai jumpa besok, buku!”",
    transitionTipEn: "Close the book together: “Bye-bye book, see you tomorrow!”",
    whyItMattersId: "Membaca dialogis memperkuat fokus visual, kosakata, dan kelekatan emosional.",
    whyItMattersEn: "Dialogic reading deepens attention, vocabulary, and bonding.",
  },
];

export const patienceRatingValues = [1, 2, 3] as const;
export type PatienceRating = (typeof patienceRatingValues)[number];

export const PATIENCE_RATING_LABELS: Record<PatienceRating, { id: string; en: string }> = {
  1: { id: "Masih belajar sabar", en: "Still practicing" },
  2: { id: "Cukup tenang", en: "Fairly calm" },
  3: { id: "Tenang & sabar", en: "Calm & patient" },
};

export interface StimulationCheckinResponseItem {
  questionCode: string;
  score: number; // 0 = jarang/tidak, 1 = kadang, 2 = sering
}

export interface StimulationCheckinRecord {
  id: string;
  childId: string;
  responses: StimulationCheckinResponseItem[];
  prioritySkills: StimulationSkill[];
  hasBiologicalFlag: boolean;
  hasOverstimulationFlag: boolean;
  notes: string | null;
  checkedAt: string;
  createdAt: string;
}

export interface DailyStimulationSummary {
  todayCompletedCodes: string[];
  todayCompletedCount: number;
  dailyTargetCount: number;
  sessionsLast7Days: number;
  totalMinutesLast7Days: number;
  streakDays: number;
  averagePatienceRating: number | null;
  skillCountsLast7Days: Record<StimulationSkill, number>;
}

export interface StimulationOverview {
  childAgeMonths: number;
  ageRange: AgeRangeKey;
  todayDate: string;
  prioritySkills: StimulationSkill[];
  hasBiologicalFlag: boolean;
  hasOverstimulationFlag: boolean;
  latestCheckin: StimulationCheckinRecord | null;
  availableQuestions: StimulationCheckinQuestion[];
  dailyMissions: StimulationMission[];
  summary: DailyStimulationSummary;
}

export const submitStimulationCheckinSchema = z.object({
  responses: z
    .array(
      z.object({
        questionCode: z.string().min(1).max(64),
        score: z.number().int().min(0).max(2),
      }),
    )
    .min(1)
    .max(20),
  notes: z.string().max(500).nullable().optional(),
  checkedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)")
    .optional(),
});
export type SubmitStimulationCheckinInput = z.infer<typeof submitStimulationCheckinSchema>;

export const completeStimulationSessionSchema = z.object({
  missionCode: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  domain: z.enum(["gross_motor", "fine_motor", "language", "social_emotional"]),
  skillTag: z.enum(stimulationSkills),
  durationMinutes: z.number().int().min(1).max(60).default(5),
  patienceRating: z.number().int().min(1).max(3),
  notes: z.string().max(500).nullable().optional(),
});
export type CompleteStimulationSessionInput = z.infer<typeof completeStimulationSessionSchema>;
