import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { IllustrationPanel } from "./IllustrationPanel";
import { TrustIndicators } from "./TrustIndicators";

export function HeroSection({ id }: { id?: string }) {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  const trustItems = isId
    ? [
        { label: "Kurva WHO" },
        { label: "Jadwal IDAI" },
        { label: "Skrining KPSP" },
        { label: "Log Nutrisi" },
        { label: "Asisten Telegram" },
      ]
    : [
        { label: "WHO Growth Charts" },
        { label: "IDAI Vaccination Schedule" },
        { label: "KPSP Screening" },
        { label: "Nutrition Log" },
        { label: "Telegram AI" },
      ];

  return (
    <section id={id} className="bg-canvas px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-6xl">
        <div className="items-center gap-12 lg:flex lg:gap-16">
          <div className="lg:w-6/12">
            <p className="inline-flex items-center rounded-full border border-teal-200/70 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              {isId ? "1.000 Hari Pertama & Usia 0–5 Tahun" : "First 1,000 Days · Ages 0–5"}
            </p>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
              {isId ? "Setiap langkah tumbuh kembang" : "Every child's journey"}
              <span className="mt-1 block text-teal-700">
                {isId ? "layak didampingi dengan tenang." : "deserves a calm guiding hand."}
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              {isId
                ? "Catat pertumbuhan WHO, jadwal imunisasi IDAI, tonggak perkembangan, skrining KPSP, nutrisi, dan riwayat medis dalam satu tempat — lengkap dengan asisten AI di Telegram."
                : "Track WHO growth, IDAI vaccinations, developmental milestones, KPSP screening, nutrition, and medical records in one calm workspace — synced with your Telegram AI assistant."}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
              >
                {isId ? "Mulai Sekarang" : "Start Your Journey"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-line-strong bg-surface px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-teal-300 hover:bg-surface-warm"
              >
                {isId ? "Masuk ke Akun" : "Sign In"}
              </Link>
            </div>
            <p className="mt-5 text-sm">
              <a
                href="#about"
                className="font-medium text-ink-subtle underline underline-offset-4 transition-colors hover:text-teal-700"
              >
                {isId ? "Pelajari tentang masa Golden Age" : "Learn more about the Golden Age"}
              </a>
            </p>
          </div>

          <div className="mt-12 lg:mt-0 lg:w-6/12">
            <IllustrationPanel />
          </div>
        </div>

        <TrustIndicators items={trustItems} />
      </div>
    </section>
  );
}
