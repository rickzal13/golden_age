import { calculateAgeMonths } from "@golden-age/shared";
import { Baby, ChevronDown } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import "../../lib/i18n";
import { useSelectedChild } from "../layout/ChildContext";

export interface ChildSelectorProps {
  onChange?: (id: string) => void;
  variant?: "card" | "header";
}

export function ChildSelector({ onChange, variant = "card" }: ChildSelectorProps) {
  const { t } = useTranslation();
  const state = useSelectedChild();
  const fallbackId = useId();
  const selectId = variant === "card" ? "selected-child" : `selected-child-${fallbackId}`;

  const ageMonths = state.selected
    ? Math.max(0, Math.floor(calculateAgeMonths(new Date(state.selected.dateOfBirth))))
    : null;

  const avatar = state.selected ? (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-xs font-bold text-teal-800">
      {state.selected.photoUrl ? (
        <img src={state.selected.photoUrl} alt="" className="h-8 w-8 object-cover" />
      ) : (
        state.selected.name.slice(0, 1).toUpperCase()
      )}
    </span>
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
      <Baby className="h-4 w-4" aria-hidden="true" />
    </span>
  );

  if (variant === "header") {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <div className="relative flex min-w-0 items-center gap-2 rounded-full border border-line bg-surface-warm py-1 pl-1 pr-3 transition-colors hover:border-teal-300">
          {avatar}
          <div className="flex min-w-0 flex-col">
            <label htmlFor={selectId} className="sr-only">
              {t("common.selectedChild")}
            </label>
            <div className="relative flex items-center">
              <select
                id={selectId}
                className="max-w-[140px] cursor-pointer appearance-none truncate bg-transparent pr-5 text-sm font-semibold text-ink focus:outline-none sm:max-w-[180px]"
                value={state.selected?.id ?? ""}
                disabled={state.loading || !state.children.length}
                onChange={(e) => {
                  state.select(e.target.value);
                  onChange?.(e.target.value);
                }}
              >
                {!state.children.length && (
                  <option value="">
                    {state.loading ? t("common.loadingChildren") : t("common.noChildSelected")}
                  </option>
                )}
                {state.children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-ink-subtle"
                aria-hidden="true"
              />
            </div>
            {ageMonths !== null && (
              <span className="hidden text-[11px] leading-tight text-ink-muted sm:block">
                {t("common.monthsOld", { count: ageMonths })}
              </span>
            )}
          </div>
        </div>
        {state.error && (
          <button
            type="button"
            onClick={() => void state.retry()}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            {t("common.retry")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-teal-200/60 bg-teal-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {avatar}
          <div>
            <label htmlFor={selectId} className="block text-xs font-semibold uppercase tracking-wide text-teal-800">
              {t("common.selectedChild")}
            </label>
            {ageMonths !== null && (
              <span className="text-xs text-teal-700">
                {t("common.monthsOld", { count: ageMonths })}
              </span>
            )}
          </div>
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <select
            id={selectId}
            className="w-full cursor-pointer appearance-none rounded-xl border border-teal-200 bg-surface py-2.5 pl-4 pr-9 text-sm font-medium text-ink focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
            value={state.selected?.id ?? ""}
            disabled={state.loading || !state.children.length}
            onChange={(e) => {
              state.select(e.target.value);
              onChange?.(e.target.value);
            }}
          >
            {!state.children.length && (
              <option value="">
                {state.loading ? t("common.loadingChildren") : t("common.noChildSelected")}
              </option>
            )}
            {state.children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {t("common.born", { date: c.dateOfBirth })}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700"
            aria-hidden="true"
          />
        </div>
      </div>
      {state.error && (
        <button
          type="button"
          onClick={() => void state.retry()}
          className="mt-2 text-xs font-semibold text-teal-700 hover:underline"
        >
          {t("common.unableLoadChildren")}
        </button>
      )}
    </div>
  );
}
