import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AppLanguage, setAppLanguage } from "../../lib/i18n";

export function LanguageToggle({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { i18n, t } = useTranslation();
  const current: AppLanguage = i18n.language === "id" ? "id" : "en";

  const handleSelect = (lang: AppLanguage) => {
    if (lang !== current) {
      setAppLanguage(lang);
    }
  };

  const displayClass = /\bhidden\b/.test(className) ? "" : "inline-flex";

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={`${displayClass} items-center gap-0.5 rounded-[10px] border border-line bg-surface-warm p-[3px] ${className}`}
    >
      {!compact && <Globe className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />}
      {(["en", "id"] as const).map((lang) => {
        const active = current === lang;
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(lang)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 ${
              active
                ? "bg-teal-600 text-white"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {lang}
          </button>
        );
      })}
    </div>
  );
}
