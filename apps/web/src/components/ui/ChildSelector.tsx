import { calculateAgeMonths } from "@golden-age/shared";
import { Baby, Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import "../../lib/i18n";
import { useSelectedChild } from "../layout/ChildContext";

export interface ChildSelectorProps {
  onChange?: (id: string) => void;
  variant?: "card" | "header";
}

export function ChildSelector({ onChange, variant = "card" }: ChildSelectorProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const state = useSelectedChild();
  const fallbackId = useId();
  const selectId = variant === "card" ? "selected-child" : `selected-child-${fallbackId}`;
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  const ageMonths = state.selected
    ? Math.max(0, Math.floor(calculateAgeMonths(new Date(state.selected.dateOfBirth))))
    : null;

  const renderAvatar = (photoUrl: string | null | undefined, name: string | undefined, size: "sm" | "md") => {
    const dim = size === "sm" ? "h-6 w-6 text-[11px]" : "h-10 w-10 text-sm";
    if (!name) {
      return (
        <span
          className={`flex shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-subtle ${dim}`}
        >
          <Baby className={size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5"} aria-hidden="true" />
        </span>
      );
    }
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 font-bold text-teal-800 ${dim}`}
      >
        {photoUrl ? (
          <img src={photoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          name.slice(0, 1).toUpperCase()
        )}
      </span>
    );
  };

  if (variant === "header") {
    if (state.loading && !state.children.length) {
      return (
        <div
          aria-label={t("common.loadingChildren")}
          className="h-9 w-28 animate-pulse rounded-xl bg-surface-warm"
        />
      );
    }

    if (state.error && !state.children.length) {
      return (
        <button
          type="button"
          onClick={() => void state.retry()}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          {isId ? "Gagal memuat anak" : t("common.retry")}
        </button>
      );
    }

    if (!state.children.length) {
      return (
        <span className="truncate text-xs font-medium text-ink-subtle">
          {isId ? "Belum ada anak" : t("common.noChildSelected")}
        </span>
      );
    }

    const sheetMarkup = sheetOpen ? (
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
        <button
          type="button"
          aria-label={t("common.closeDialog")}
          className="fixed inset-0 bg-teal-900/30 backdrop-blur-xs"
          onClick={() => setSheetOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isId ? "Pilih Anak" : "Switch Child"}
          className="safe-area-pb relative z-10 w-full max-w-md rounded-t-3xl border border-line bg-surface shadow-xl sm:rounded-3xl"
        >
          <div className="p-5">
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden" />
            <div className="flex items-center justify-between gap-3 px-1">
              <h2 className="text-base font-bold text-ink">
                {isId ? "Pilih Anak" : "Switch Child"}
              </h2>
              <Link
                to="/children"
                onClick={() => setSheetOpen(false)}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                {isId ? "Kelola" : "Manage"}
              </Link>
            </div>
            <ul className="mt-3 max-h-[60vh] space-y-1.5 overflow-y-auto">
              {state.children.map((child) => {
                const isActive = state.selected?.id === child.id;
                const months = Math.max(
                  0,
                  Math.floor(calculateAgeMonths(new Date(child.dateOfBirth))),
                );
                return (
                  <li key={child.id}>
                    <button
                      type="button"
                      onClick={() => {
                        state.select(child.id);
                        onChange?.(child.id);
                        setSheetOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 ${
                        isActive
                          ? "bg-teal-50 text-teal-900"
                          : "text-ink hover:bg-surface-warm"
                      }`}
                    >
                      {renderAvatar(child.photoUrl, child.name, "md")}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{child.name}</p>
                        <p className="text-xs text-ink-muted">
                          {t("common.monthsOld", { count: months })}
                        </p>
                      </div>
                      {isActive && (
                        <Check className="h-4.5 w-4.5 shrink-0 text-teal-700" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    ) : null;

    return (
      <>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          aria-label={t("common.selectedChild")}
          className="inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-surface px-2 py-1 pr-3 text-left shadow-xs transition-colors hover:border-teal-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600"
        >
          {renderAvatar(state.selected?.photoUrl, state.selected?.name, "sm")}
          <span className="max-w-[130px] truncate text-[13px] font-semibold text-ink sm:max-w-[180px]">
            {state.selected?.name}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
        </button>

        {typeof document !== "undefined" && sheetMarkup
          ? createPortal(sheetMarkup, document.body)
          : null}
      </>
    );
  }

  return (
    <div className="rounded-2xl border border-teal-200/60 bg-teal-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {renderAvatar(state.selected?.photoUrl, state.selected?.name, "md")}
          <div>
            <label
              htmlFor={selectId}
              className="block text-xs font-semibold uppercase tracking-wide text-teal-800"
            >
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
