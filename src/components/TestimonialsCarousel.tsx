"use client";
import { useCallback, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Quote, Star } from "lucide-react";
import type { ReviewRec } from "@/lib/data";
import { SectionHeading } from "./HomeSections";
import { Reveal } from "./Reveal";
import { cn } from "@/lib/utils";

export type CarouselReview = ReviewRec & { propertyName: string; location: string };

const variants = {
  enter: (d: number) => ({ x: d >= 0 ? 90 : -90, opacity: 0, scale: 0.97 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (d: number) => ({ x: d >= 0 ? -90 : 90, opacity: 0, scale: 0.97 }),
};

/**
 * Testimonials carousel: swipe/drag with spring settle, arrows, dots and
 * keyboard support. Shows REAL reviews only — hides entirely when none.
 */
export default function TestimonialsCarousel({ reviews }: { reviews: CarouselReview[] }) {
  const [[index, dir], setIndex] = useState<[number, number]>([0, 0]);
  const reduced = useReducedMotion();
  const count = reviews.length;

  const paginate = useCallback((d: number) => {
    setIndex(([i]) => [(i + d + count) % count, d]);
  }, [count]);

  if (!count) return null;
  const r = reviews[index];

  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Guest testimonials">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Guest Stories"
          title="Stays that ended with five stars"
          sub="Real reviews from completed NenyaHome stays — one review per booking, only after checkout."
        />

        <Reveal className="mx-auto mt-14 max-w-3xl">
          <div
            role="group"
            aria-roledescription="carousel"
            aria-label="Guest reviews"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") { e.preventDefault(); paginate(-1); }
              if (e.key === "ArrowRight") { e.preventDefault(); paginate(1); }
            }}
            className="relative rounded-[32px] bg-mist px-6 py-10 shadow-soft outline-none focus-visible:ring-[3px] focus-visible:ring-wood sm:px-12"
          >
            <Quote className="h-9 w-9 fill-skyframe text-skyframe" aria-hidden />
            <div className="relative mt-5 min-h-[190px] overflow-hidden" aria-live="polite">
              <AnimatePresence initial={false} custom={dir} mode="popLayout">
                <motion.figure
                  key={r.id}
                  custom={dir}
                  variants={reduced ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } } : variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={reduced ? { duration: 0.25 } : { type: "spring", stiffness: 260, damping: 30 }}
                  drag={reduced ? false : "x"}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.75}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -70 || info.velocity.x < -450) paginate(1);
                    else if (info.offset.x > 70 || info.velocity.x > 450) paginate(-1);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${count}`}
                >
                  <blockquote className="text-xl font-medium leading-relaxed text-ink sm:text-2xl">“{r.comment}”</blockquote>
                  <span className="mt-5 flex gap-1" aria-label={`Rated ${r.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={n <= r.rating ? "h-5 w-5 fill-amber-400 text-amber-400" : "h-5 w-5 text-neutral-300"} aria-hidden />
                    ))}
                  </span>
                  <figcaption className="mt-5 flex items-center gap-3">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>
                      {r.customerName.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink">{r.customerName}</span>
                      <span className="block text-xs text-neutral-500">{r.propertyName}{r.location ? ` · ${r.location}` : ""}</span>
                    </span>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <div className="flex items-center gap-2" role="tablist" aria-label="Choose review">
                {reviews.map((rev, i) => (
                  <button
                    key={rev.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Review ${i + 1}: ${rev.customerName}`}
                    onClick={() => setIndex([i, i > index ? 1 : -1])}
                    className="grid h-8 w-8 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                  >
                    <span className={cn("block rounded-full bg-ink transition-all duration-500", i === index ? "h-2.5 w-7 bg-wood" : "h-2.5 w-2.5 bg-ink/25 hover:bg-ink/50")} aria-hidden />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => paginate(-1)}
                  aria-label="Previous review"
                  className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => paginate(1)}
                  aria-label="Next review"
                  className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                >
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </button>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-neutral-500">Swipe, drag, or use the arrow keys.</p>
        </Reveal>
      </div>
    </section>
  );
}
