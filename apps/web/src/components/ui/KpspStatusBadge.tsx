import { KPSP_INTERPRETATION_META, type KpspInterpretation } from "@golden-age/shared";

interface KpspStatusBadgeProps {
  interpretation: KpspInterpretation;
  yesCount: number;
  totalQuestions: number;
  compact?: boolean;
}

const STYLES: Record<KpspInterpretation, { box: string; pill: string; badge: string }> = {
  appropriate: {
    box: "border-emerald-200 bg-emerald-50",
    pill: "bg-emerald-600 text-white",
    badge: "bg-emerald-100 text-emerald-800",
  },
  doubtful: {
    box: "border-amber-200 bg-amber-50",
    pill: "bg-amber-500 text-white",
    badge: "bg-amber-100 text-amber-800",
  },
  deviation: {
    box: "border-rose-200 bg-rose-50",
    pill: "bg-rose-600 text-white",
    badge: "bg-rose-100 text-rose-800",
  },
};

export function KpspStatusBadge({
  interpretation,
  yesCount,
  totalQuestions,
  compact,
}: KpspStatusBadgeProps) {
  const meta = KPSP_INTERPRETATION_META[interpretation];
  const style = STYLES[interpretation];

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${style.badge}`}
      >
        {meta.label} ({yesCount}/{totalQuestions})
      </span>
    );
  }

  return (
    <div className={`rounded-xl border p-4 ${style.box}`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${style.pill}`}
        >
          {meta.code}
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-900">
            {meta.label} — Skor {yesCount}/{totalQuestions}
          </p>
          <p className="mt-1 text-xs text-gray-700 leading-relaxed">{meta.recommendation}</p>
        </div>
      </div>
    </div>
  );
}
