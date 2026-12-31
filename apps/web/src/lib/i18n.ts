import i18next from "i18next";
import { initReactI18next } from "react-i18next";

export type AppLanguage = "en" | "id";

export const LANGUAGE_STORAGE_KEY = "golden-age-lang";

function readStoredLanguage(): AppLanguage {
  if (typeof window === "undefined") return "en";
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return value === "id" ? "id" : "en";
  } catch {
    return "en";
  }
}

export function setAppLanguage(lang: AppLanguage): void {
  void i18next.changeLanguage(lang);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }
}

const resources = {
  en: {
    translation: {
      app: {
        name: "Golden Age",
        tagline: "Growing together",
        description: "Child Growth & Development Tracking",
      },
      nav: {
        dashboard: "Dashboard",
        children: "My Children",
        growth: "Growth",
        milestones: "Milestones",
        stimulation: "Stimulation",
        play: "Play & Learn",
        kpsp: "KPSP Screening",
        nutrition: "Nutrition",
        medical: "Medical",
        vaccinations: "Vaccinations",
        profile: "Profile",
        adminAi: "Admin AI",
        more: "More",
        mainNavigation: "Main navigation",
        openMenu: "Open menu",
        closeMenu: "Close menu",
        skipToContent: "Skip to content",
      },
      common: {
        loading: "Loading…",
        retry: "Retry",
        cancel: "Cancel",
        save: "Save",
        addChild: "Add Child",
        selectedChild: "Selected child",
        noChildSelected: "No child selected",
        loadingChildren: "Loading children…",
        unableLoadChildren: "Unable to load children. Retry",
        welcome: "Welcome, {{name}}",
        signOut: "Sign Out",
        signingOut: "Signing out…",
        signOutFailed: "Sign out failed. Please retry.",
        language: "Language",
        monthsOld_one: "{{count}} month old",
        monthsOld_other: "{{count}} months old",
        born: "born {{date}}",
        overdue: "overdue",
        due: "due",
        overdueCount: "{{count}} overdue",
        closeDialog: "Close dialog",
        dismissNotification: "Dismiss notification",
        recordingProgress: "Recording progress",
      },
      dashboard: {
        eyebrow: "Your family at a glance",
        title: "A little progress, every day.",
        subtitle: "Stay close to your child's growth and care.",
        reminders: "Reminders",
        loadingReminders: "Loading reminders…",
        unableLoadReminders: "Unable to load reminders. Retry",
        allCaughtUp: "You're all caught up",
        addFirstChildTitle: "Add your first child",
        addFirstChildAction: "Create a child profile to start tracking",
        growthTitle: "Growth overview",
        loadingGrowth: "Loading measurements…",
        unableLoadGrowth: "Unable to load growth. Retry",
        noGrowthRecords: "No growth records yet",
        viewGrowth: "View growth",
        vaccinesTitle: "Vaccination records",
        loadingVaccines: "Loading vaccinations…",
        unableLoadVaccines: "Unable to load vaccinations. Retry",
        dosesRecorded: "/ {{total}} doses recorded",
        recordingProgressNote: "Recording progress includes future doses.",
        scheduleUnavailable: "Schedule unavailable for this country.",
        manageVaccinations: "Manage vaccinations",
        milestonesTitle: "Developmental milestones",
        loadingMilestones: "Loading milestones…",
        unableLoadMilestones: "Unable to load milestones. Retry",
        milestonesAchieved: "/ {{total}} milestones achieved",
        currentAgeRange: "Current age range:",
        noMilestones: "No milestone data available.",
        manageMilestones: "Manage milestones",
        quickActions: "Quick actions",
        actionChildProfile: "Child profile",
        actionRecordGrowth: "Record growth",
        actionRecordVaccination: "Record vaccination",
        actionTrackMilestones: "Track milestones",
        actionTrackNutrition: "Track nutrition",
        actionMedicalHistory: "Medical history",
        weight: "Weight",
        height: "Height",
        totalRecords: "Records",
        statusHealthy: "Healthy range",
        statusAttention: "Needs attention",
        statusBelow: "Below range",
        statusUnknown: "Pending",
        lastMeasured: "Last measured {{date}}",
        retryAction: "Retry",
      },
    },
  },
  id: {
    translation: {
      app: {
        name: "Golden Age",
        tagline: "Tumbuh bersama",
        description: "Pemantauan Tumbuh Kembang Anak",
      },
      nav: {
        dashboard: "Beranda",
        children: "Anak Saya",
        growth: "Tumbuh",
        milestones: "Tonggak",
        stimulation: "Stimulasi",
        play: "Bermain & Belajar",
        kpsp: "Skrining KPSP",
        nutrition: "Nutrisi",
        medical: "Medis",
        vaccinations: "Vaksinasi",
        profile: "Profil",
        adminAi: "Admin AI",
        more: "Lainnya",
        mainNavigation: "Navigasi utama",
        openMenu: "Buka menu",
        closeMenu: "Tutup menu",
        skipToContent: "Lompat ke konten",
      },
      common: {
        loading: "Memuat…",
        retry: "Coba lagi",
        cancel: "Batal",
        save: "Simpan",
        addChild: "Tambah Anak",
        selectedChild: "Anak terpilih",
        noChildSelected: "Belum ada anak dipilih",
        loadingChildren: "Memuat data anak…",
        unableLoadChildren: "Gagal memuat data anak. Coba lagi",
        welcome: "Halo, {{name}}",
        signOut: "Keluar",
        signingOut: "Sedang keluar…",
        signOutFailed: "Gagal keluar. Silakan coba lagi.",
        language: "Bahasa",
        monthsOld_one: "{{count}} bulan",
        monthsOld_other: "{{count}} bulan",
        born: "lahir {{date}}",
        overdue: "terlewat",
        due: "jadwal",
        overdueCount: "{{count}} terlewat",
        closeDialog: "Tutup dialog",
        dismissNotification: "Tutup notifikasi",
        recordingProgress: "Progres pencatatan",
      },
      dashboard: {
        eyebrow: "Ringkasan keluarga Anda",
        title: "Sedikit kemajuan, setiap hari.",
        subtitle: "Pantau tumbuh kembang dan kesehatan si kecil dengan tenang.",
        reminders: "Pengingat",
        loadingReminders: "Memuat pengingat…",
        unableLoadReminders: "Gagal memuat pengingat. Coba lagi",
        allCaughtUp: "Semua jadwal sudah terpenuhi",
        addFirstChildTitle: "Tambahkan anak pertama Anda",
        addFirstChildAction: "Buat profil anak untuk mulai memantau",
        growthTitle: "Ringkasan pertumbuhan",
        loadingGrowth: "Memuat pengukuran…",
        unableLoadGrowth: "Gagal memuat pertumbuhan. Coba lagi",
        noGrowthRecords: "Belum ada catatan pertumbuhan",
        viewGrowth: "Lihat pertumbuhan",
        vaccinesTitle: "Catatan vaksinasi",
        loadingVaccines: "Memuat vaksinasi…",
        unableLoadVaccines: "Gagal memuat vaksinasi. Coba lagi",
        dosesRecorded: "/ {{total}} dosis tercatat",
        recordingProgressNote: "Progres mencakup jadwal dosis mendatang.",
        scheduleUnavailable: "Jadwal tidak tersedia untuk negara ini.",
        manageVaccinations: "Kelola vaksinasi",
        milestonesTitle: "Tonggak perkembangan",
        loadingMilestones: "Memuat tonggak…",
        unableLoadMilestones: "Gagal memuat tonggak. Coba lagi",
        milestonesAchieved: "/ {{total}} tonggak tercapai",
        currentAgeRange: "Rentang usia saat ini:",
        noMilestones: "Belum ada data tonggak.",
        manageMilestones: "Kelola tonggak",
        quickActions: "Aksi cepat",
        actionChildProfile: "Profil anak",
        actionRecordGrowth: "Catat pertumbuhan",
        actionRecordVaccination: "Catat vaksinasi",
        actionTrackMilestones: "Pantau tonggak",
        actionTrackNutrition: "Catat nutrisi",
        actionMedicalHistory: "Riwayat medis",
        weight: "Berat",
        height: "Tinggi",
        totalRecords: "Catatan",
        statusHealthy: "Rentang sehat",
        statusAttention: "Perlu perhatian",
        statusBelow: "Di bawah rentang",
        statusUnknown: "Menunggu",
        lastMeasured: "Terakhir diukur {{date}}",
        retryAction: "Coba lagi",
      },
    },
  },
} as const;

const initialLang = readStoredLanguage();

i18next.use(initReactI18next).init({
  resources,
  lng: initialLang,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== "undefined") {
  document.documentElement.lang = initialLang;
}

export { i18next };
