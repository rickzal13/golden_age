import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AppLanguage, setAppLanguage } from "../../lib/i18n";

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const current: AppLanguage = i18n.language === "id" ? "id" : "en";

  const handleSelect = (lang: AppLanguage) => {
    if (lang !== current) {
      setAppLanguage(lang);
    }
  };

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={`inline-flex items-center gap-1 rounded-xl border border-line bg-surface-warm p-1 ${className}`}
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
      {(["en", "id"] as const).map((lang) => {
        const active = current === lang;
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(lang)}
            className={`rounded-lg px-2 py-1 text-xs font-semibold uppercase transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 ${
              active
                ? "bg-surface text-teal-800 shadow-sm"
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
