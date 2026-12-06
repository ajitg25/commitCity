import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/seo/faq-data";

interface PageFaqProps {
  id: string;
  heading: string;
  items: readonly FaqItem[];
}

/** Page-scoped FAQ. Pair it with `<JsonLd data={createFaqSchema(items)} />`. */
export function PageFaq({ id, heading, items }: PageFaqProps) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8"
    >
      <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
        Frequently Asked Questions
      </span>
      <h2
        id={`${id}-heading`}
        className="mt-2 text-xl font-extrabold text-white"
      >
        {heading}
      </h2>
      <div className="mt-5 space-y-2.5">
        {items.map((item) => (
          <details
            key={item.question}
            className="faq-item group rounded-2xl border border-slate-400/15 bg-slate-900/65 px-4 py-3.5 transition open:border-sky-400/35 open:bg-slate-900/90"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-white">
              <span>{item.question}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 group-open:text-sky-300" />
            </summary>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
