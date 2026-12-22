"use client";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { CategoryRec, PropertyRec } from "@/lib/data";
import PropertyCard from "./PropertyCard";
import { SectionHeading } from "./HomeSections";
import { Reveal } from "./Reveal";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Interactive category explorer: tabs with a shared layoutId underline
 * (docs: layout animations), property cards crossfade + reflow below via
 * AnimatePresence. Real API data. Reduced motion: plain grid, no motion.
 */
export default function CategoryExplorer({ categories, properties }: { categories: CategoryRec[]; properties: PropertyRec[] }) {
  const published = useMemo(() => properties.filter((p) => p.isPublished), [properties]);
  const [active, setActive] = useState(categories[0]?.id ?? "");
  const reduced = useReducedMotion();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of published) m[p.categoryId] = (m[p.categoryId] || 0) + 1;
    return m;
  }, [published]);

  const shown = useMemo(
    () => published.filter((p) => p.categoryId === active).slice(0, 6),
    [published, active],
  );
  const activeCat = categories.find((c) => c.id === active);

  const onTabKey = (e: KeyboardEvent, i: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (i + 1) % categories.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + categories.length) % categories.length;
    if (next === null) return;
    e.preventDefault();
    setActive(categories[next].id);
    tabRefs.current[next]?.focus();
  };

  const cardAnim = reduced
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.94, y: 18 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.94, y: 18 },
      };

  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Explore homes by category">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Explore by Category"
          title="Find your kind of home"
          sub="Tap a category — the homes below glide to meet you. Every home is verified, with one fixed nightly price."
        />

        <Reveal className="mt-12">
          <div
            role="tablist"
            aria-label="Property categories"
            className="flex gap-1 overflow-x-auto border-b border-black/10 pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((c, i) => {
              const isActive = c.id === active;
              return (
                <button
                  key={c.id}
                  ref={(el) => { tabRefs.current[i] = el; }}
                  type="button"
                  role="tab"
                  id={`cat-tab-${c.id}`}
                  aria-selected={isActive}
                  aria-controls="cat-explorer-panel"
                  onClick={() => setActive(c.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood",
                    isActive ? "text-ink" : "text-neutral-500 hover:text-ink",
                  )}
                >
                  {c.name}
                  <span className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums transition-colors",
                    isActive ? "bg-wood text-white" : "bg-mist text-neutral-500",
                  )}>
                    {counts[c.id] || 0}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="cat-underline"
                      className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-wood"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                      aria-hidden
                    />
                  )}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div id="cat-explorer-panel" role="tabpanel" aria-labelledby={`cat-tab-${active}`} className="mt-10">
          {shown.length === 0 ? (
            <Reveal className="mx-auto max-w-lg rounded-[28px] bg-mist p-10 text-center">
              <p className="text-lg font-bold text-ink">No {activeCat?.name || "homes"} published yet</p>
              <p className="mt-2 text-sm text-neutral-500">Our verified partners are preparing {activeCat?.name.toLowerCase() || "homes"} — check another category meanwhile.</p>
            </Reveal>
          ) : (
            <>
              <motion.div layout={!reduced} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {shown.map((p) => (
                    <motion.div
                      key={p.id}
                      layout={!reduced}
                      initial={cardAnim.initial}
                      animate={cardAnim.animate}
                      exit={cardAnim.exit}
                      transition={{ duration: reduced ? 0.2 : 0.45, ease: EASE }}
                      className="h-full"
                    >
                      <PropertyCard property={p} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
              <Reveal className="mt-12 text-center">
                <Button asChild variant="outline" size="lg">
                  <Link href={`/properties?category=${encodeURIComponent(active)}`} aria-label={`View all ${activeCat?.name || ""} properties`}>
                    View all {activeCat?.name} properties <ArrowRight />
                  </Link>
                </Button>
              </Reveal>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
