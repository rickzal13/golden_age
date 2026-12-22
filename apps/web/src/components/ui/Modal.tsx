import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";

interface ModalProps {
  children: ReactNode;
  onClose: () => void;
  title?: string;
  description?: string;
  busy?: boolean;
}

export function Modal({
  children,
  onClose,
  title = "Form",
  description,
  busy = false,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.showModal();
    return () => {
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-busy={busy}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          if (!busy) onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-teal-900/35 backdrop:backdrop-blur-sm sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%_-_2rem)] sm:max-w-lg sm:rounded-2xl"
    >
      <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface p-6">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-teal-700">
            Golden Age
          </p>
          <h2 id={titleId} className="text-xl font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-2 text-sm text-ink-muted">{description}</p>}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-ink-muted transition-colors hover:bg-teal-50 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>
      <fieldset
        disabled={busy}
        className="min-w-0 space-y-4 p-6 [&_input]:rounded-xl [&_input]:border-line [&_input]:bg-surface-warm [&_input]:px-4 [&_input]:py-3 [&_input:focus]:border-teal-500 [&_input:focus]:bg-surface [&_input:focus]:ring-2 [&_input:focus]:ring-teal-100 [&_select]:rounded-xl [&_select]:border-line [&_select]:bg-surface-warm [&_select]:px-4 [&_select]:py-3"
      >
        {children}
      </fieldset>
    </dialog>
  );
}
