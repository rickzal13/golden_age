import { Activity, CheckCircle2, Sparkles, Syringe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../../components/ui/Badge";
import { ProgressBar } from "../../../components/ui/ProgressBar";

/** Live miniature preview styled after the Modern Warm Clinical dashboard. */
export function IllustrationPanel() {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Subtle warm ambient backing */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-teal-100/60 via-canvas to-amber-100/40"
      />

      <div className="space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-lg">
        {/* Mini ChildSelector header */}
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800">
              A
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Aisyah</p>
              <p className="text-xs text-ink-subtle">{isId ? "12 bulan" : "12 months old"}</p>
            </div>
          </div>
          <Badge variant="success">{isId ? "Rentang sehat" : "Healthy range"}</Badge>
        </div>

        {/* Mini Growth Card */}
        <div className="rounded-2xl border border-line bg-surface-warm/70 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Activity className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              {isId ? "Pertumbuhan WHO" : "WHO Growth"}
            </span>
            <span className="text-[11px] font-medium text-teal-700">
              {isId ? "Persentil 58" : "58th percentile"}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface p-2.5">
              <p className="text-[11px] text-ink-subtle">{isId ? "Berat" : "Weight"}</p>
              <p className="text-lg font-bold tabular-nums text-ink">
                9.4 <span className="text-xs font-normal text-ink-muted">kg</span>
              </p>
            </div>
            <div className="rounded-xl bg-surface p-2.5">
              <p className="text-[11px] text-ink-subtle">{isId ? "Tinggi" : "Height"}</p>
              <p className="text-lg font-bold tabular-nums text-ink">
                74.8 <span className="text-xs font-normal text-ink-muted">cm</span>
              </p>
            </div>
          </div>
          <div className="mt-3 h-14 w-full overflow-hidden rounded-xl bg-surface px-2 pt-2">
            <svg viewBox="0 0 220 44" className="h-full w-full" aria-hidden="true">
              <path
                d="M4 38 Q 60 28, 110 22 T 216 10"
                fill="none"
                stroke="#d6d0c4"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <path
                d="M4 36 C 48 30, 82 22, 126 17 C 164 13, 192 9, 216 6"
                fill="none"
                stroke="#0d9488"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="216" cy="6" r="4" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Mini Vaccination + Milestone meters */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2 rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Syringe className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>{isId ? "Vaksinasi" : "Vaccines"}</span>
            </div>
            <p className="text-base font-bold tabular-nums text-ink">
              14<span className="text-xs font-normal text-ink-muted">/20</span>
            </p>
            <ProgressBar value={70} label="Sample vaccination progress" tone="teal" />
          </div>
          <div className="space-y-2 rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>{isId ? "Tonggak" : "Milestones"}</span>
            </div>
            <p className="text-base font-bold tabular-nums text-ink">
              18<span className="text-xs font-normal text-ink-muted">/21</span>
            </p>
            <ProgressBar value={86} label="Sample milestone progress" tone="emerald" />
          </div>
        </div>

        {/* Mini calm status footer */}
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isId ? "Semua jadwal minggu ini terpenuhi" : "All reminders caught up this week"}</span>
        </div>
      </div>
    </div>
  );
}
