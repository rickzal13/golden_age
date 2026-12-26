import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  Heart,
  Mail,
  Send,
  Sparkles,
  Stethoscope,
  Syringe,
  Utensils,
  Volume2,
  WandSparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { FAQSection } from "../../features/landing/components/FAQSection";
import {
  type FeatureCard,
  FeatureSection,
} from "../../features/landing/components/FeatureSection";
import { Footer } from "../../features/landing/components/Footer";
import { HeroSection } from "../../features/landing/components/HeroSection";
import { LandingHeader } from "../../features/landing/components/LandingHeader";

export default function HomePage() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  const featureCards: FeatureCard[] = isId
    ? [
        {
          icon: <Activity className="h-5 w-5" aria-hidden="true" />,
          title: "Grafik Pertumbuhan WHO",
          description:
            "Pantau berat, tinggi, dan lingkar kepala dengan kurva persentil WHO interaktif dan indikator status warna yang jelas.",
        },
        {
          icon: <Syringe className="h-5 w-5" aria-hidden="true" />,
          title: "Jadwal Imunisasi IDAI",
          description:
            "Ikuti jadwal imunisasi anak lengkap dengan progres dosis dasar & booster, catatan KIPI, dan kartu imunisasi siap cetak.",
        },
        {
          icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
          title: "Milestone & Skrining KPSP",
          description:
            "Checklist perkembangan sesuai usia dilengkapi skrining KPSP, deteksi tanda bahaya dini, dan panduan stimulasi harian.",
        },
        {
          icon: <Utensils className="h-5 w-5" aria-hidden="true" />,
          title: "Nutrisi & MPASI",
          description:
            "Catat sesi ASI, makan utama, keragaman kelompok gizi, dan reaksi alergi makanan beserta panduan tekstur sesuai usia.",
        },
        {
          icon: <Stethoscope className="h-5 w-5" aria-hidden="true" />,
          title: "Riwayat Medis",
          description:
            "Simpan kunjungan dokter, diagnosis, alergi aktif, obat, dan jadwal kontrol ulang di satu garis waktu yang rapi.",
        },
        {
          icon: <Bot className="h-5 w-5" aria-hidden="true" />,
          title: "Asisten AI & Pengingat Telegram",
          description:
            "Tanya kondisi anak, catat berat/tinggi/vaksin, dan terima pengingat tepat waktu langsung lewat Telegram tanpa membuka aplikasi.",
        },
      ]
    : [
        {
          icon: <Activity className="h-5 w-5" aria-hidden="true" />,
          title: "WHO Growth Charts",
          description:
            "Track weight, height, and head circumference against interactive WHO percentile curves with clear status indicators.",
        },
        {
          icon: <Syringe className="h-5 w-5" aria-hidden="true" />,
          title: "IDAI Vaccination Schedule",
          description:
            "Follow the national immunization timeline with primary & booster progress, AEFI logs, and printable vaccination cards.",
        },
        {
          icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
          title: "Milestones & KPSP Screening",
          description:
            "Age-based developmental checklists paired with KPSP screening, early red-flag detection, and daily stimulation guides.",
        },
        {
          icon: <Utensils className="h-5 w-5" aria-hidden="true" />,
          title: "Nutrition & MPASI Logs",
          description:
            "Log breastfeeding sessions, daily meals, food group diversity, and reactions alongside age-appropriate texture guidance.",
        },
        {
          icon: <Stethoscope className="h-5 w-5" aria-hidden="true" />,
          title: "Medical History",
          description:
            "Keep doctor visits, active allergies, diagnoses, treatments, and follow-up schedules organized in one timeline.",
        },
        {
          icon: <Bot className="h-5 w-5" aria-hidden="true" />,
          title: "Telegram AI & Reminders",
          description:
            "Ask questions, log growth or vaccines, and receive timely reminders directly in Telegram — synced with the web app.",
        },
      ];

  const playLearnCards = isId
    ? [
        {
          icon: <Volume2 className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-teal-50 text-teal-700",
          title: "Mini-Game Tebak Suara",
          description:
            "12 ilustrasi cat air hangat (hewan, alat musik, kendaraan) lengkap dengan suara audio, kartu pengenalan besar, dan fakta unik dwibahasa.",
        },
        {
          icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-amber-50 text-amber-700",
          title: "Cerita Interaktif Pendek",
          description:
            "Cerita tenang 5 halaman dwibahasa (ID/EN) dengan pilihan sederhana, fitur bacakan suara, dan pemantik obrolan hangat orang tua.",
        },
        {
          icon: <WandSparkles className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-rose-50 text-rose-700",
          title: "Bank Soal Keluarga & AI",
          description:
            "Orang tua dapat menambah soal suara & cerita sendiri atau membuat draf otomatis dengan AI — bisa dicek dan diedit sebelum disimpan.",
        },
      ]
    : [
        {
          icon: <Volume2 className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-teal-50 text-teal-700",
          title: "Sound Quiz Mini-Game",
          description:
            "12 warm watercolor illustrations (animals, instruments, vehicles) paired with audio cues, big reveal cards, and bilingual fun facts.",
        },
        {
          icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-amber-50 text-amber-700",
          title: "Interactive Short Stories",
          description:
            "Calm 5-page bilingual stories (ID/EN) with gentle choices, read-aloud audio, and parent-child discussion prompts.",
        },
        {
          icon: <WandSparkles className="h-5 w-5" aria-hidden="true" />,
          tone: "bg-rose-50 text-rose-700",
          title: "Family Content Bank & AI",
          description:
            "Parents can input custom sound quizzes and stories, or draft them with AI — always preview and edit before saving.",
        },
      ];

  const playPreviewImages = [
    {
      src: "/media/play/images/cat.jpg",
      alt: isId ? "Ilustrasi cat air kucing" : "Watercolor cat illustration",
      label: isId ? "Kucing" : "Cat",
    },
    {
      src: "/media/play/images/piano.jpg",
      alt: isId ? "Ilustrasi cat air piano mainan" : "Watercolor toy piano illustration",
      label: "Piano",
    },
    {
      src: "/media/play/images/train.jpg",
      alt: isId ? "Ilustrasi cat air kereta api" : "Watercolor train illustration",
      label: isId ? "Kereta" : "Train",
    },
  ];

  const telegramCommands = isId
    ? [
        { cmd: "/weight 8.2", desc: "Catat berat badan" },
        { cmd: "/height 75", desc: "Catat tinggi badan" },
        { cmd: "/vaccine", desc: "Cek & catat imunisasi" },
        { cmd: "/milestone", desc: "Tandai tonggak tercapai" },
        { cmd: "/status", desc: "Ringkasan tumbuh kembang" },
        { cmd: "“Berapa berat terakhir Aisyah?”", desc: "Tanya asisten AI" },
      ]
    : [
        { cmd: "/weight 8.2", desc: "Log weight" },
        { cmd: "/height 75", desc: "Log height" },
        { cmd: "/vaccine", desc: "Check & record vaccines" },
        { cmd: "/milestone", desc: "Mark milestones achieved" },
        { cmd: "/status", desc: "Latest growth & milestones" },
        { cmd: "“What is Aisyah's latest weight?”", desc: "Ask the AI assistant" },
      ];

  const steps = isId
    ? [
        {
          number: "1",
          title: "Buat akun orang tua",
          description: "Daftar dalam hitungan detik dan pilih bahasa favorit Anda.",
        },
        {
          number: "2",
          title: "Tambahkan profil anak",
          description: "Isi nama, tanggal lahir, dan catatan kelahiran dasar.",
        },
        {
          number: "3",
          title: "Catat rutin dengan mudah",
          description: "Simpan pertumbuhan, imunisasi, nutrisi, dan milestone dari web atau Telegram.",
        },
        {
          number: "4",
          title: "Pantau & terima pengingat",
          description: "Lihat tren di dashboard bersih dan dapatkan pengingat jadwal tepat waktu.",
        },
      ]
    : [
        {
          number: "1",
          title: "Create an account",
          description: "Sign up as a parent in under a minute and pick EN or ID.",
        },
        {
          number: "2",
          title: "Add your child",
          description: "Enter name, date of birth, and optional birth measurements.",
        },
        {
          number: "3",
          title: "Log updates simply",
          description: "Record growth, vaccines, meals, and milestones from web or Telegram.",
        },
        {
          number: "4",
          title: "Track & get reminded",
          description: "Read trends in 3 seconds and receive timely reminders before due dates.",
        },
      ];

  const faqItems = isId
    ? [
        {
          question: "Apa itu masa Golden Age?",
          answer:
            "Masa Golden Age merujuk pada 1.000 hari pertama kehidupan hingga usia 5 tahun — periode paling penting bagi perkembangan otak, pertumbuhan fisik, dan kesehatan emosional anak.",
        },
        {
          question: "Apakah data anak saya aman?",
          answer:
            "Ya. Kredensial terenkripsi saat dikirim, autentikasi memakai JWT RS256 dan cookie HttpOnly, dan data setiap anak hanya dapat diakses oleh pemilik akun yang sah.",
        },
        {
          question: "Apakah Golden Age menggantikan dokter anak?",
          answer:
            "Tidak. Golden Age adalah alat pencatatan dan pemantauan untuk membantu orang tua lebih siap saat berkonsultasi dengan dokter atau tenaga kesehatan.",
        },
        {
          question: "Bisakah saya terhubung dengan lebih dari satu akun Telegram?",
          answer:
            "Bisa. Anda dapat menautkan beberapa akun Telegram (misalnya ayah dan ibu) di halaman Profile → Notifications & Telegram agar sama-sama menerima pengingat dan dapat mencatat data.",
        },
        {
          question: "Apakah fitur berbagi keluarga (Family Sharing) sudah tersedia?",
          answer:
            "Saat ini akun keluarga dapat berbagi akses pengingat melalui multi-akun Telegram. Fitur undangan akun web terpisah dengan peran viewer/editor masuk dalam roadmap pengembangan berikutnya.",
        },
        {
          question: "Apakah Golden Age gratis digunakan?",
          answer:
            "Ya, seluruh fitur inti untuk orang tua — grafik pertumbuhan, imunisasi, milestone, KPSP, nutrisi, riwayat medis, dan asisten Telegram — gratis digunakan.",
        },
      ]
    : [
        {
          question: "What is the Golden Age?",
          answer:
            "The Golden Age refers to the first 1,000 days of a child's life through age 5 — a critical window for brain development, physical growth, and emotional well-being.",
        },
        {
          question: "Is my child's data secure?",
          answer:
            "Yes. Credentials are encrypted in transit, authentication uses RS256 JWT with HttpOnly refresh cookies, and child records are strictly scoped to their owner.",
        },
        {
          question: "Does this replace doctor visits?",
          answer:
            "No. Golden Age is a calm monitoring and record-keeping tool that helps you bring organized growth, vaccination, and medical history to every pediatric visit.",
        },
        {
          question: "Can I connect more than one Telegram account?",
          answer:
            "Yes! You can bind multiple Telegram accounts (for example both parents) under Profile → Notifications & Telegram so everyone receives reminders and can log updates.",
        },
        {
          question: "Is web-based Family Sharing available yet?",
          answer:
            "Right now families can stay synced via multi-account Telegram binding. Separate web-app invitations with viewer/editor roles are planned on our upcoming roadmap.",
        },
        {
          question: "Is Golden Age free?",
          answer:
            "Yes, the core tracking features for parents — WHO growth charts, vaccinations, milestones, KPSP, nutrition, medical history, and Telegram assistant — are free.",
        },
      ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <LandingHeader />

      <main>
        <HeroSection id="home" />

        {/* What is the Golden Age */}
        <section id="about" className="border-y border-line bg-surface px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-5xl">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                {isId ? "Mengapa Ini Penting" : "Why It Matters"}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {isId ? "Apa itu masa Golden Age?" : "What is the Golden Age?"}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                {isId
                  ? "Dari lahir hingga usia 5 tahun, otak anak berkembang sangat pesat membentuk lebih dari 1 juta koneksi saraf setiap detik. Nutrisi, imunisasi, stimulasi, dan pemantauan rutin membentuk fondasi kesehatan seumur hidup."
                  : "From birth to age 5, a child's brain forms over 1 million neural connections every second. Consistent nutrition, immunizations, stimulation, and monitoring lay the foundation for lifelong well-being."}
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Brain className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  {isId ? "Perkembangan Otak" : "Brain Development"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {isId
                    ? "90% pertumbuhan otak terjadi sebelum usia 5 tahun — pengalaman awal membentuk kemampuan belajar dan perilaku."
                    : "90% of brain growth happens before age 5. Early experiences build the foundation for learning and behavior."}
                </p>
              </div>
              <div className="rounded-2xl border border-teal-200/70 bg-teal-50/60 p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  {isId ? "Pertumbuhan Fisik" : "Physical Growth"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {isId
                    ? "Berat lahir biasanya naik tiga kali lipat pada usia 12 bulan. Kurva WHO membantu memantau lintasan sehatnya."
                    : "Children triple their birth weight by 12 months. WHO standards help keep their trajectory on a healthy path."}
                </p>
              </div>
              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  {isId ? "Kesehatan Emosional" : "Emotional Health"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {isId
                    ? "Ikatan yang hangat dan responsif membangun rasa aman — kunci kesehatan mental sepanjang hidup."
                    : "Responsive, loving relationships create secure attachment — essential for lifelong mental well-being."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Unified 6-card Feature Grid (symmetrical 3x2, zero orphan cards) */}
        <FeatureSection
          id="features"
          surface="canvas"
          eyebrow={isId ? "Fitur Utama" : "Everything in One Place"}
          title={
            isId
              ? "Dirancang tenang agar terbaca dalam 3 detik"
              : "Designed calm, readable in 3 seconds"
          }
          subtitle={
            isId
              ? "Satu aplikasi rapi untuk memantau seluruh kebutuhan tumbuh kembang anak."
              : "Every core health tool parents need — thoughtfully organized without clutter."
          }
          cards={featureCards}
          columns={3}
        />

        {/* Play & Learn Spotlight */}
        <section
          id="play-learn"
          className="border-t border-line bg-surface-warm px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  {isId ? "Baru • Play & Learn" : "New • Play & Learn"}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  {isId
                    ? "Belajar & bermain tenang untuk usia emas"
                    : "Calm play & learning for the golden years"}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-ink-muted">
                  {isId
                    ? "Dilengkapi 36 ide aktivitas bermain sesuai usia (0–60 bulan), permainan sensorik lembut, dan bank soal kustom yang bisa diisi orang tua atau dibantu AI."
                    : "Includes 36 age-matched play ideas (0–60 months), gentle sensory mini-games, and a custom family bank parents can create manually or draft with AI."}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {playPreviewImages.map((img) => (
                  <div
                    key={img.src}
                    className="overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-sm"
                  >
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      className="h-14 w-14 rounded-xl object-cover sm:h-16 sm:w-16"
                    />
                    <p className="mt-1 text-center text-[11px] font-medium text-ink-muted">
                      {img.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {playLearnCards.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-sm"
                >
                  <div>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.tone}`}
                    >
                      {card.icon}
                    </span>
                    <h3 className="mt-4 text-base font-bold text-ink">{card.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {card.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-200/70 bg-surface px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-ink-muted">
                <span className="font-semibold text-teal-800">
                  {isId ? "Ramah anak & bebas iklan: " : "Child-safe & ad-free: "}
                </span>
                {isId
                  ? "Dilengkapi pengingat bijak screen-time WHO untuk anak di bawah 2 tahun dan gerbang orang tua sebelum mengelola konten."
                  : "Includes gentle WHO screen-time guidance for under-2s and a parent gate before managing custom content."}
              </p>
              <Link
                to="/signup"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
              >
                {isId ? "Coba Gratis" : "Try Free"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Golden Age on Telegram */}
        <section id="telegram" className="border-y border-line bg-surface px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <div className="items-center gap-12 lg:grid lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Telegram AI Assistant
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  {isId ? "Golden Age, langsung di Telegram" : "Golden Age, right on Telegram"}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-ink-muted">
                  {isId
                    ? "Tanya perkembangan anak, catat penimbangan, dan terima pengingat jadwal tanpa harus selalu membuka browser."
                    : "Chat naturally, log updates in seconds, and receive vaccine or check-up reminders without opening the app."}
                </p>
                <p className="mt-5 text-sm text-ink-subtle">
                  {isId ? "Hubungkan di " : "Connect under "}
                  <span className="font-semibold text-teal-700">
                    Profile → Notifications &amp; Telegram
                  </span>
                </p>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:col-span-7 lg:mt-0">
                {telegramCommands.map((item) => (
                  <div
                    key={item.cmd}
                    className="rounded-2xl border border-line bg-surface-warm/70 p-4 transition-colors hover:border-teal-200"
                  >
                    <p className="font-mono text-sm font-semibold text-teal-800">{item.cmd}</p>
                    <p className="mt-1 text-xs text-ink-muted">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Why Early Detection Matters */}
        <section id="benefits" className="bg-canvas px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl space-y-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              {isId ? "Kesadaran, Bukan Kecemasan" : "Awareness, Not Anxiety"}
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isId ? "Mengapa deteksi dini sangat berarti" : "Why early detection matters"}
            </h2>
            <p className="text-base leading-relaxed text-ink-muted">
              {isId
                ? "Pemantauan rutin bukan untuk membuat cemas, melainkan membangun kepekaan. Perubahan kecil yang sering terlewat akan langsung terlihat jelas pada grafik pertumbuhan dan riwayat perkembangan."
                : "Regular monitoring isn't about worry — it's about awareness. Small patterns that are easy to miss become clear right away on a growth chart and milestone timeline."}
            </p>
            <blockquote className="rounded-r-2xl border-l-4 border-teal-600 bg-surface px-5 py-4 shadow-sm">
              <p className="text-sm font-medium leading-relaxed text-teal-800">
                {isId
                  ? "Intervensi dini adalah langkah paling efektif bagi kesehatan anak. Semakin cepat perubahan dikenali, semakin mudah ditangani bersama tenaga kesehatan."
                  : "Early intervention is the most powerful tool in child health. The sooner a delay or deficiency is spotted, the easier it is to support — often with simple changes to nutrition or routine."}
              </p>
            </blockquote>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="border-y border-line bg-surface px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-5xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              {isId ? "Langkah Mudah" : "Simple Workflow"}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isId ? "Cara kerja Golden Age" : "How it works"}
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              {isId
                ? "Mulai dalam hitungan menit — tanpa perlu latar belakang medis."
                : "Get started in minutes — no medical knowledge required."}
            </p>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-line bg-surface-warm/60 p-6 text-left"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white shadow-sm">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <FAQSection
          id="faq"
          eyebrow={isId ? "Pertanyaan Umum" : "FAQ"}
          title={isId ? "Yang sering ditanyakan" : "Frequently Asked Questions"}
          items={faqItems}
        />

        {/* Closing CTA */}
        <section className="bg-canvas px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="mx-auto max-w-5xl rounded-3xl bg-teal-900 px-6 py-12 text-center text-white shadow-sm sm:px-12 sm:py-16">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {isId
                ? "Mulai pantau tumbuh kembang si kecil hari ini"
                : "Start tracking your child's journey today"}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-teal-100 sm:text-base">
              {isId
                ? "Buat akun gratis dalam hitungan detik dan rasakan pengalaman pencatatan kesehatan anak yang lebih tenang."
                : "Create a free parent account in seconds and experience calmer, clearer child health tracking."}
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-teal-900 shadow-sm transition-colors hover:bg-teal-50"
              >
                {isId ? "Daftar Gratis" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
              >
                {isId ? "Masuk" : "Sign In"}
              </Link>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="border-t border-line bg-surface px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {isId ? "Kontak & Bantuan" : "Contact"}
            </h2>
            <p className="mt-2 text-sm text-ink-muted sm:text-base">
              {isId
                ? "Ada pertanyaan atau masukan? Kami senang mendengarnya."
                : "Questions or feedback? We'd love to hear from you."}
            </p>
            <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
              <div className="flex items-start gap-4 rounded-2xl border border-line bg-surface-warm/60 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Email</p>
                  <a
                    href="mailto:support@goldenage.app"
                    className="mt-0.5 block text-sm font-medium text-teal-700 hover:underline"
                  >
                    support@goldenage.app
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl border border-line bg-surface-warm/60 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Send className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Telegram</p>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    {isId
                      ? "Hubungkan akun di Profile → Notifications & Telegram untuk chat dengan asisten."
                      : "Connect your account under Profile → Notifications & Telegram to chat with our assistant."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
