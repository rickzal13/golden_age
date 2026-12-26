import { ChevronDown } from "lucide-react";
import { useState } from "react";

interface FAQItem {
  question: string;
  answer: string;
}

function FAQAccordion({ item }: { item: FAQItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink transition-colors hover:bg-surface-warm/70 sm:px-6"
      >
        <span>{item.question}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-subtle transition-transform ${open ? "rotate-180 text-teal-700" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="px-5 pb-5 text-sm leading-relaxed text-ink-muted sm:px-6">
          {item.answer}
        </div>
      )}
    </div>
  );
}

export function FAQSection({
  items,
  id,
  eyebrow = "FAQ",
  title = "Frequently Asked Questions",
}: {
  items: FAQItem[];
  id?: string;
  eyebrow?: string;
  title?: string;
}) {
  return (
    <section id={id} className="bg-canvas px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{eyebrow}</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
        </div>
        <div className="mt-10 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          {items.map((item) => (
            <FAQAccordion key={item.question} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
