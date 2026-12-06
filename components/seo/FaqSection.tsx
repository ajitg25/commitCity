import { ChevronDown } from "lucide-react";
import {
  GITROPOLIS_FAQ_ITEMS,
  GITROPOLIS_HOWTO_STEPS,
} from "@/lib/seo/faq-data";

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-14 pt-6 sm:px-6"
    >
      <div className="rounded-3xl border border-slate-400/20 bg-[#091224]/92 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* How It Works */}
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
              How Gitropolis Works
            </span>
            <h2
              id="faq-heading"
              className="mt-2 text-2xl font-extrabold text-white"
            >
              From 2026 Commits to a 3D Skyline
            </h2>
            <ol className="mt-5 space-y-4">
              {GITROPOLIS_HOWTO_STEPS.map((step, idx) => (
                <li
                  key={step.name}
                  className="flex gap-3 rounded-2xl border border-slate-400/15 bg-slate-900/70 p-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-xs font-bold text-sky-300">
                    {idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">{step.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Native Semantic FAQ */}
          <div className="lg:col-span-7">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Frequently Asked Questions
            </span>
            <div className="mt-4 space-y-2.5">
              {GITROPOLIS_FAQ_ITEMS.map((item) => (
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
          </div>
        </div>
      </div>
    </section>
  );
}
