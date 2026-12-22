"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { ChevronsLeftRight } from "lucide-react";
import { SectionHeading } from "./HomeSections";
import { Reveal } from "./Reveal";

/**
 * Day/night reveal: drag the handle (or use arrow keys on it) and the same
 * house slides from day to evening. Clip animated with clip-path transform
 * only. Default 55% split right after guide mount (keyboard OK).
 */
export default function DayNightSlider({ dayImage, nightImage }: { dayImage: string; nightImage: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const pct = useMotionValue(55);
  const [pctState, setPctState] = useState(55);
  const reduced = useReducedMotion();
  const dragging = useRef(false);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize(el.clientWidth));
    ro.observe(el); setSize(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const v = Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100));
    pct.set(v); setPctState(v);
  }, [pct]);

  const onPointerDown = (e: ReactPointerEvent) => {
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };
  const onPointerMove = (e: ReactPointerEvent) => { if (dragging.current) updateFromClientX(e.clientX); };
  const endDrag = () => { dragging.current = false; };

  const onHandleKey = (e: React.KeyboardEvent) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = Math.max(4, pctState - 4);
    else if (e.key === "ArrowRight") next = Math.min(96, pctState + 4);
    else if (e.key === "Home") next = 4;
    else if (e.key === "End") next = 96;
    if (next === null) return;
    e.preventDefault();
    pct.set(next); setPctState(next);
  };

  return (
    <section className="bg-cream px-4 py-20 sm:px-10 sm:py-28" aria-label="Day and night views of a home">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Day & Night"
          title="Same home, two moods"
          sub="Drag the handle — bright mornings and warm evenings, in the very same house."
        />

        <Reveal className="mt-14">
          <div
            ref={ref}
            className="relative mx-auto aspect-[4/3] max-w-6xl touch-none overflow-hidden rounded-[28px] bg-mist shadow-lift ring-1 ring-black/5 select-none sm:aspect-[16/9]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {/* DAY base */}
            <Image src={dayImage} alt="" fill priority={false} sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1152px" className="object-cover" draggable={false} />
            {/* NIGHT overlay clipped from the right */}
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pctState}%)` }}>
              <Image
                src={nightImage}
                alt="The same house at evening, windows glowing warm"
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1152px"
                className="object-cover brightness-[0.72] saturate-[1.15]"
                draggable={false}
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-indigo-950/35 via-transparent to-indigo-900/10" />
            </div>

            {/* labels */}
            <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs font-bold uppercase tracking-widest text-ink backdrop-blur">Day</span>
            <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-ink/70 px-3 py-1 text-xs font-bold uppercase tracking-widest text-white backdrop-blur">Evening</span>

            {/* handle line + knob (keyboard accessible) */}
            <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-lift" style={{ left: `${pctState}%` }} />
            <button
              ref={handleRef}
              type="button"
              role="slider"
              aria-label="Day and night divider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pctState)}
              aria-valuetext={`${Math.round(100 - pctState)} percent day, ${Math.round(pctState)} percent evening`}
              onKeyDown={onHandleKey}
              className="absolute top-1/2 z-20 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full bg-white text-ink shadow-lift ring-1 ring-black/10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
              style={{ left: `${pctState}%` }}
            >
              <ChevronsLeftRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <p className="mt-4 text-center text-sm text-neutral-500">
            Tip: drag the handle, or focus it and press <span className="font-bold text-ink">←</span> <span className="font-bold text-ink">→</span>.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
