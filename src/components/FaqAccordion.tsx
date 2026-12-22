"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { SectionHeading } from "./HomeSections";
import { Reveal } from "./Reveal";
import { cn } from "@/lib/utils";

export interface FaqItem { q: string; a: string }

/**
 * FAQ accordion: smooth height animation via AnimatePresence, one answer
 * open at a time, full keyboard support through native buttons.
 */
export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion();
  const clean = (items || []).filter((i) => i.q && i.a);
  if (!clean.length) return null;

  return (
    <section className="bg-cream px-4 py-20 sm:px-10 sm:py-28" aria-label="Frequently asked questions">
      <div className="mx-auto max-w-4xl">
        <SectionHeading
          eyebrow="Good to Know"
          title="Questions, answered"
          sub="Booking, paying after your stay, cancelling, and joining as a partner."
        />

        <div className="mt-14 space-y-3">
          {clean.map((item, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={item.q} delay={i * 0.06}>
                <div className={cn("overflow-hidden rounded-[24px] shadow-soft transition-colors duration-500", isOpen ? "bg-white ring-1 ring-wood/30" : "bg-white")}>
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-a-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-wood"
                    >
                      <span className="text-base font-bold text-ink sm:text-lg">{item.q}</span>
                      <span className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all duration-500",
                        isOpen ? "rotate-45 bg-wood text-white" : "bg-mist text-ink",
                      )}>
                        <Plus className="h-4 w-4" aria-hidden />
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="answer"
                        id={`faq-a-${i}`}
                        role="region"
                        aria-labelledby={`faq-q-${i}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: reduced ? 0.2 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-6 text-[15px] leading-relaxed text-neutral-600">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
