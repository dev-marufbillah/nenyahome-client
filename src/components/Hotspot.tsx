"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import type { HotspotPin } from "@/lib/data";
import { SectionHeading } from "./HomeSections";
import { Reveal } from "./Reveal";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Interactive image hotspot: pulsing pins on one large home photo. Hover,
 * tap or focus a pin and a small card springs open with a photo + one line
 * (spring settle per Motion docs). All content is admin-editable site data.
 * Reduced motion: no pulse, simple fade.
 */
export default function Hotspot({ image, pins }: { image: string; pins: HotspotPin[] }) {
  const [active, setActive] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, margin: "-80px" });

  // gently invite: open the first pin once the photo scrolls into view
  useEffect(() => {
    if (inView && pins.length) {
      const t = setTimeout(() => setActive((a) => (a === null ? 0 : a)), reduced ? 0 : 500);
      return () => clearTimeout(t);
    }
  }, [inView, pins.length, reduced]);

  // Escape closes the open card
  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!pins?.length) return null;
  const pin = active !== null ? pins[active] : null;

  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Home highlights">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Inside the Home"
          title="Details worth noticing"
          sub="Tap a pin to peek inside — kitchens, balconies, bedrooms and gardens, exactly as our verified partners photograph them."
        />

        <Reveal className="mt-14">
          <div
            ref={boxRef}
            className="relative mx-auto aspect-[4/3] max-w-6xl overflow-hidden rounded-[28px] bg-mist shadow-lift ring-1 ring-black/5 sm:aspect-[16/9]"
            data-testid="hotspot-box"
          >
            <Image
              src={image}
              alt="A verified NenyaHome house exterior"
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1152px"
              className="object-cover"
              loading="lazy"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />

            {pins.map((p, i) => {
              const isOpen = active === i;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setActive(isOpen ? null : i)}
                  onMouseEnter={() => { if (window.matchMedia("(pointer: fine)").matches) setActive(i); }}
                  onFocus={() => setActive(i)}
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Hide" : "Show"} ${p.label}: ${p.text}`}
                  className="group absolute z-20 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                >
                  {!reduced && (
                    <span aria-hidden className={cn("absolute inset-0 animate-ping rounded-full bg-white/50", isOpen && "bg-wood/40")} />
                  )}
                  <span className={cn(
                    "relative grid h-9 w-9 place-items-center rounded-full shadow-lift transition-all duration-500",
                    isOpen ? "rotate-45 bg-wood text-white" : "bg-white/95 text-ink group-hover:scale-110",
                  )}>
                    <Plus className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="sr-only">{p.label}</span>
                </button>
              );
            })}

            <AnimatePresence>
              {pin && (
                <div
                  className="absolute z-30 w-64 max-w-[78vw]"
                  style={{
                    left: `clamp(132px, ${pin.x}%, calc(100% - 132px))`,
                    top: `${pin.y}%`,
                    transform: pin.y < 32 ? "translate(-50%, 26px)" : "translate(-50%, calc(-100% - 26px))",
                  }}
                >
                  <motion.div
                    key={pin.label}
                    role="note"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: reduced ? 1 : 0.92 }}
                    transition={reduced ? { duration: 0.2 } : { type: "spring", stiffness: 320, damping: 24 }}
                    className="flex items-center gap-3 rounded-[20px] bg-white/95 p-3 shadow-lift backdrop-blur"
                  >
                    <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-[14px] bg-mist">
                      <Image src={pin.image} alt="" fill sizes="80px" className="object-cover" loading="lazy" />
                    </span>
                    <span>
                      <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-wood">{pin.label}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-ink">{pin.text}</span>
                    </span>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
