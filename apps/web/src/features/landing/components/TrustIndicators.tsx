import { CheckCircle2 } from "lucide-react";

interface TrustItem {
  label: string;
}

export function TrustIndicators({ items }: { items: TrustItem[] }) {
  return (
    <div className="mt-12 border-t border-line pt-6">
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-medium text-ink-muted lg:justify-start">
        {items.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
