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
      className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-gray-100 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-teal-900/40 backdrop:backdrop-blur-sm"
    >
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white p-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            Golden Age
          </p>
          <h2 id={titleId} className="text-xl font-semibold">
            {title}
          </h2>
          {description && <p className="mt-2 text-sm text-gray-500">{description}</p>}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close dialog"
          className="rounded-xl bg-gray-50 px-4 py-2 text-gray-500 hover:bg-teal-50 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-50"
        >
          ×
        </button>
      </header>
      <fieldset
        disabled={busy}
        className="min-w-0 p-6 space-y-4 [&_input]:rounded-xl [&_input]:border-gray-200 [&_input]:bg-gray-50 [&_input]:px-4 [&_input]:py-3 [&_input:focus]:border-teal-500 [&_input:focus]:bg-white [&_input:focus]:ring-2 [&_input:focus]:ring-teal-100 [&_select]:rounded-xl [&_select]:border-gray-200 [&_select]:bg-gray-50 [&_select]:px-4 [&_select]:py-3"
      >
        {children}
      </fieldset>
    </dialog>
  );
}
