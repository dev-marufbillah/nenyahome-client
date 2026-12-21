"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import type { BookPage } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Static fallback: pages as normal cards (reduced-motion / no-JS via <noscript> list on the page). */
export function StaticBookPages({ pages }: { pages: BookPage[] }) {
  return (
    <section className="bg-mist px-4 py-16 sm:px-10" aria-label="Our story">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">Our story, page by page</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p, i) => (
            <article key={p.title} className="paper overflow-hidden rounded-[24px] shadow-soft ring-1 ring-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.title} className="aspect-[16/10] w-full object-cover" loading="lazy" />
              <div className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-wood">Page {String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-1 text-xl font-bold text-ink">{p.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-600">{p.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

interface SpreadPage extends BookPage { cta?: boolean }

function PageFace({ page, num, total }: { page: SpreadPage; num: string; total: string }) {
  return (
    <div className="paper flex h-full flex-col overflow-hidden p-4 sm:p-7" aria-label={`Page ${num}: ${page.title}`}>
      <span className="relative block min-h-[30%] flex-1 overflow-hidden rounded-[16px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={page.image} alt={page.title} className="absolute inset-0 h-full w-full object-cover" loading="lazy" draggable={false} />
      </span>
      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.24em] text-wood">NenyaHome · Our Story</p>
      <h3 className="mt-1.5 text-balance text-[22px] font-bold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[28px]">{page.title}</h3>
      <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed text-neutral-600 sm:text-sm">{page.text}</p>
      {page.cta && (
        <Link href="/properties" className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-wood">
          Explore Properties <ArrowRight className="h-4 w-4" />
        </Link>
      )}
      <p className="mt-auto pt-3 text-[11px] font-semibold tabular-nums text-neutral-400">{num} / {total}</p>
    </div>
  );
}

function Sheet({
  front, back, progress, index, total, flipCount, frontNum, backNum, totalLabel,
}: {
  front: SpreadPage; back: SpreadPage; progress: MotionValue<number>; index: number; total: number;
  flipCount: number; frontNum: string; backNum: string; totalLabel: string;
}) {
  const start = index / total;
  const end = (index + 1) / total;
  const rotateY = useTransform(progress, [start, end], [0, -180]);
  const shade = useTransform(progress, [start, (start + end) / 2, end], [0, 0.12, 0]);
  const flipped = flipCount > index;
  return (
    <motion.div
      className="book-sheet absolute inset-y-0 left-1/2 w-1/2 max-lg:left-0 max-lg:w-full"
      style={{ rotateY, transformOrigin: "left center", zIndex: flipped ? index + 2 : total - index + 2 }}
    >
      <div className="book-face absolute inset-0 overflow-hidden rounded-r-[18px] rounded-l-none shadow-[inset_6px_0_18px_rgba(0,0,0,0.10)] max-lg:rounded-[18px]">
        <PageFace page={front} num={frontNum} total={totalLabel} />
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: shade }} />
      </div>
      <div className="book-face absolute inset-0 overflow-hidden rounded-l-[18px] rounded-r-none shadow-[inset_-6px_0_18px_rgba(0,0,0,0.10)] max-lg:rounded-[18px]" style={{ transform: "rotateY(180deg)" }}>
        <PageFace page={back} num={backNum} total={totalLabel} />
      </div>
    </motion.div>
  );
}

export default function StoryBook({ pages }: { pages: BookPage[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [flips, setFlips] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const sheets: { front: SpreadPage; back: SpreadPage }[] = [];
  for (let i = 0; i * 2 < pages.length; i++) {
    const front = pages[i * 2];
    const back = pages[i * 2 + 1] || { title: "Your story starts here", text: "274+ verified homes are waiting. Explore properties and book your stay — pay only after you check out.", image: front.image, cta: true };
    sheets.push({ front, back });
  }
  const total = sheets.length;
  const intro: SpreadPage = { title: "Our story, beautifully bound", text: "Keep scrolling and leaf through NenyaHome like a printed brochure — story, promise, partners and the places themselves.", image: pages[0]?.image || "" };
  const closing: SpreadPage = { title: "Your story starts here", text: "Every great stay begins with a first page. 274+ verified homes are waiting — explore, book, and pay only after your stay.", image: pages[pages.length - 1]?.image || "", cta: true };
  const totalLabel = String(pages.length + 2).padStart(2, "0");

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setFlips(Math.max(0, Math.min(total, Math.floor(v * total))));
  });

  const scrollToFlips = (count: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    // Land mid-segment ((count+0.5)/total) — NOT segment start: the previous
    // count/total + tiny buffer was eaten by the Lenis offset, so flips
    // never registered and Next/arrow keys appeared dead.
    const ratio = count >= total ? 1 : Math.min(0.995, (count + 0.5) / total);
    const y = top + ratio * scrollable;
    const lenis = (window as unknown as { __lenis?: { scrollTo: (t: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight || r.bottom < 0) return;
      if (e.key === "ArrowRight") scrollToFlips(Math.min(total, flips + 1));
      if (e.key === "ArrowLeft") scrollToFlips(Math.max(0, flips - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flips, total]);

  if (reduced || pages.length === 0) return <StaticBookPages pages={pages} />;

  return (
    <section aria-label="About NenyaHome — our story book">
      <div ref={ref} className="relative h-[380vh] lg:h-[520vh]">
        <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden bg-mist px-3 pt-20">
          <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-wood sm:mb-6">
            <BookOpen className="h-4 w-4" /> About NenyaHome · Our Story
          </p>

          <div className="book-scene relative w-[min(980px,94vw)]">
            <div className="relative aspect-[4/5] max-h-[58svh] w-full overflow-hidden rounded-[20px] shadow-lift ring-1 ring-black/10 sm:aspect-[16/10] sm:max-h-[64svh]">
              {/* base spread */}
              <div className="absolute inset-0 grid grid-cols-1 lg:grid-cols-2">
                <div className="relative hidden overflow-hidden rounded-l-[20px] lg:block">
                  <PageFace page={intro} num="01" total={totalLabel} />
                </div>
                <div className="relative overflow-hidden rounded-l-[20px] rounded-r-[20px] lg:rounded-l-none lg:rounded-r-[20px]">
                  <PageFace page={closing} num={totalLabel} total={totalLabel} />
                </div>
              </div>
              {/* spine */}
              <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-[40] hidden w-12 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(0,0,0,0.14),transparent)] lg:block" />
              {/* turning sheets */}
              {sheets.map((s, i) => (
                <Sheet
                  key={i} front={s.front} back={s.back} progress={scrollYProgress}
                  index={i} total={total} flipCount={flips}
                  frontNum={String(i * 2 + 2).padStart(2, "0")}
                  backNum={String(i * 2 + 3).padStart(2, "0")}
                  totalLabel={totalLabel}
                />
              ))}
            </div>
          </div>

          {/* controls: counter, progress, prev/next */}
          <div className="mt-5 flex items-center gap-4 sm:mt-7">
            <button type="button" onClick={() => scrollToFlips(Math.max(0, flips - 1))} disabled={flips === 0} aria-label="Previous page" className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-soft transition enabled:hover:bg-ink enabled:hover:text-white disabled:opacity-40">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-sm font-bold tabular-nums text-ink" aria-live="polite">
                {String(flips + 1).padStart(2, "0")} <span className="text-neutral-400">/ {String(total + 1).padStart(2, "0")} spreads</span>
              </p>
              <span className="block h-1 w-40 overflow-hidden rounded-full bg-ink/10">
                <motion.span className="block h-full origin-left bg-wood" style={{ scaleX: scrollYProgress }} />
              </span>
            </div>
            <button type="button" onClick={() => scrollToFlips(Math.min(total, flips + 1))} disabled={flips >= total} aria-label="Next page" className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white shadow-soft transition enabled:hover:bg-wood disabled:opacity-40">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
          <p className={cn("mt-2 hidden text-xs text-neutral-400 sm:block")}>Scroll, or use ← → arrow keys, to turn the pages</p>
        </div>
      </div>
    </section>
  );
}
