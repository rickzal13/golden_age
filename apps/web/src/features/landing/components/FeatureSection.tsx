import type { ReactNode } from "react";

export interface FeatureCard {
  icon: ReactNode;
  title: string;
  description: string;
}

export function FeatureSection({
  id,
  eyebrow,
  title,
  subtitle,
  cards,
  columns = 3,
  surface = "canvas",
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  cards: FeatureCard[];
  columns?: 2 | 3;
  surface?: "canvas" | "surface";
}) {
  const gridCols = columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  const bg = surface === "surface" ? "bg-surface border-y border-line" : "bg-canvas";

  return (
    <section id={id} className={`${bg} px-4 py-16 sm:px-6 sm:py-24`}>
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
          {subtitle && <p className="mt-3 text-base text-ink-muted">{subtitle}</p>}
        </div>
        <div className={`mt-12 grid gap-6 ${gridCols}`}>
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-line bg-surface p-6 shadow-sm transition-colors hover:border-teal-200"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                {card.icon}
              </div>
              <h3 className="text-base font-semibold text-ink">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{card.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
