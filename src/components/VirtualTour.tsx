"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import type { TourStage } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Static stage list — used for reduced-motion and <noscript> fallback. */
export function StaticStageList({ stages, title }: { stages: TourStage[]; title?: string }) {
  return (
    <section className="bg-mist px-4 py-16 sm:px-10" aria-label={title || "Virtual home tour"}>
      <div className="mx-auto max-w-6xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-wood">Virtual Home Tour</p>
        <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">{title || "Walk through the home, room by room"}</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2">
          {stages.map((s, i) => (
            <li key={s.key} className="overflow-hidden rounded-[28px] bg-white shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt={`${s.title} — ${s.text}`} className="aspect-[16/10] w-full object-cover" loading={i === 0 ? "eager" : "lazy"} />
              <div className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-wood">{String(i + 1).padStart(2, "0")} · {s.label}</p>
                <h3 className="mt-1 text-xl font-bold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm text-neutral-600">{s.text}</p>
                <p className="mt-2 text-xs text-neutral-400">Look for: {s.focus}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/properties" className="mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 text-sm font-bold text-white transition hover:bg-wood">
          Explore Properties <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function StageLayer({
  stage, progress, index, total,
}: { stage: TourStage; progress: MotionValue<number>; index: number; total: number }) {
  const start = index / total;
  const end = (index + 1) / total;
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const input = isFirst
    ? [0, end * 0.9, end]
    : isLast
      ? [start, start + 0.06, 1]
      : [start, start + 0.035, end - 0.035, end];
  const output = isFirst ? [1, 1, 0] : isLast ? [0, 1, 1] : [0, 1, 1, 0];
  const opacity = useTransform(progress, input, output);
  const zoomRange: [number, number] = isFirst ? [1.03, 1.12] : index % 2 === 0 ? [1.06, 1.17] : [1.17, 1.06];
  const scale = useTransform(progress, [start, end], zoomRange);
  const drift = (50 - stage.marker.x) * 4;
  const x = useTransform(progress, [start, end], [drift, drift * 0.3]);
  const y = useTransform(progress, [start, end], [(50 - stage.marker.y) * 1.2, (50 - stage.marker.y) * 0.4]);
  return (
    <motion.div className="absolute inset-0 will-change-transform" style={{ opacity, scale, x, y }} aria-hidden={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={stage.image} alt="" className="h-full w-full object-cover" loading={index === 0 ? "eager" : "lazy"} draggable={false} />
    </motion.div>
  );
}

function Caption({
  stage, index, total, active, children,
}: { stage: TourStage; index: number; total: number; active: boolean; children?: React.ReactNode }) {
  // Visibility follows the scroll-derived active stage (set in the parent from
  // scrollYProgress). A CSS transition crossfades captions deterministically —
  // the photo layers themselves remain fully scroll-scrubbed via Motion.
  return (
    <div
      aria-hidden={!active}
      className={cn(
        "pointer-events-none absolute bottom-24 left-4 max-w-md transition-all duration-500 ease-out sm:bottom-14 sm:left-10 lg:left-16",
        active ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      )}
    >
      <span className={cn("inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-widest text-ink shadow-soft transition-all duration-500", active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}>
        <MapPin className="h-3.5 w-3.5 text-wood" /> {stage.label} · {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
      </span>
      <h3 className={cn("mt-3 text-3xl font-bold leading-[1.02] tracking-[-0.03em] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.55)] transition-all delay-75 duration-500 sm:text-5xl", active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}>{stage.title}</h3>
      <p className={cn("mt-2 max-w-sm text-sm leading-relaxed text-white/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.6)] transition-all delay-150 duration-500 sm:text-[15px]", active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}>{stage.text}</p>
      <p className={cn("mt-1.5 text-xs font-medium text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.6)] transition-all delay-200 duration-500", active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}>Now viewing: {stage.focus}</p>
      {children}
    </div>
  );
}

export default function VirtualTour({ stages, compact = false, heading }: { stages: TourStage[]; compact?: boolean; heading?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [showHint, setShowHint] = useState(true);
  const activeRef = useRef(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // Butter-smooth scrub: a gentle spring settles the photo motion while the
  // active stage (captions/markers) still tracks the raw scroll position.
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.5, restDelta: 0.0005 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = Math.max(0, Math.min(stages.length - 1, Math.floor(v * stages.length)));
    activeRef.current = next;
    setActive((prev) => (prev === next ? prev : next));
    setShowHint((prev) => { const s2 = v < 0.03; return prev === s2 ? prev : s2; });
  });

  // Mid-segment target with NO lenis offset (proven fix pattern): the target
  // sits safely inside the stage's scroll segment, so the stage registers.
  const scrollToStage = useCallback((i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight;
    const y = top + ((i + 0.45) / stages.length) * scrollable;
    const lenis = (window as unknown as { __lenis?: { scrollTo: (t: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  }, [stages.length]);

  // Keyboard walking: arrows advance/retreat one stage while the tour is pinned.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (!el) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const r = el.getBoundingClientRect();
      if (!(r.top <= 0 && r.bottom >= window.innerHeight)) return;
      const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      scrollToStage(Math.max(0, Math.min(stages.length - 1, activeRef.current + dir)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scrollToStage, stages.length]);

  if (reduced || stages.length === 0) return <StaticStageList stages={stages} title={heading} />;

  return (
    <section aria-label={heading || "Scroll-driven virtual home tour"}>
      <div ref={ref} className={cn("relative", compact ? "h-[360vh] lg:h-[420vh]" : "h-[440vh] lg:h-[640vh]")}>
        <div className="sticky top-0 h-[100svh] overflow-hidden bg-ink text-white">
          {/* soft scrims for caption legibility (functional, not decorative gradients) */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-1/2 bg-black/35 [mask-image:linear-gradient(to_top,black,transparent)]" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-32 bg-black/30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 z-[6] [background:radial-gradient(120%_90%_at_50%_45%,transparent_58%,rgba(0,0,0,0.32)_100%)]" />

          {stages.map((s, i) => (
            <StageLayer key={s.key} stage={s} progress={smoothProgress} index={i} total={stages.length} />
          ))}

          {/* header */}
          <div className="pointer-events-none absolute left-4 top-24 z-20 sm:left-10 lg:left-16">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/85 [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">NenyaHome · Virtual Tour</p>
            {heading && <h2 className="mt-1 max-w-md text-balance text-2xl font-bold tracking-tight text-white drop-shadow sm:text-3xl">{heading}</h2>}
          </div>

          {/* marker dots on the photo */}
          <div className="absolute inset-0 z-10" aria-hidden={false}>
            {stages.map((s, i) => (
              <button
                key={`m-${s.key}`} type="button" onClick={() => scrollToStage(i)}
                aria-label={`Go to ${s.label}: ${s.title}`}
                aria-current={active === i ? "true" : undefined}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${s.marker.x}%`, top: `${s.marker.y}%` }}
              >
                <span className={cn("grid place-items-center rounded-full shadow-lift transition duration-500", active === i ? "h-10 w-10 scale-110 bg-wood text-white shadow-[0_0_0_3px_rgba(255,255,255,0.85),0_10px_30px_rgba(0,0,0,0.35)]" : "h-7 w-7 bg-white/70 text-ink backdrop-blur hover:scale-110 hover:bg-white")}>
                  {active === i ? <span className="h-2 w-2 animate-ping rounded-full bg-white" /> : <span className="text-[10px] font-bold">{i + 1}</span>}
                </span>
                <span className={cn("pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100", active === i && "opacity-100")}>
                  {s.label}
                </span>
              </button>
            ))}
          </div>

          {/* captions */}
          <div className="absolute inset-0 z-20">
            {stages.map((s, i) => (
              <Caption key={`c-${s.key}`} stage={s} index={i} total={stages.length} active={active === i}>
                {i === stages.length - 1 && (
                  <span className={cn("pointer-events-auto mt-5 inline-block", active === i ? "" : "pointer-events-none")}>
                    <Link href="/properties" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-ink shadow-lift transition hover:bg-wood hover:text-white">
                      Explore Properties <ArrowRight className="h-4 w-4" />
                    </Link>
                  </span>
                )}
              </Caption>
            ))}
          </div>

          {/* progress rail */}
          <nav aria-label="Tour stages" className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-1 md:flex lg:right-10">
            <span aria-hidden className="relative mr-3 mb-3 block h-28 w-px bg-white/25">
              <motion.span className="absolute inset-0 origin-top bg-white" style={{ scaleY: smoothProgress }} />
            </span>
            {stages.map((s, i) => (
              <button
                key={`r-${s.key}`} type="button" onClick={() => scrollToStage(i)}
                aria-label={`Tour stage ${i + 1}: ${s.label}`} aria-current={active === i ? "step" : undefined}
                className={cn("group flex items-center gap-2.5 rounded-full py-1 pl-3 pr-2 text-[11px] font-bold uppercase tracking-widest transition", active === i ? "bg-white text-ink shadow-soft" : "text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.65)] hover:text-white")}
              >
                <span className="hidden lg:inline">{s.label}</span>
                <span className={cn("h-1.5 w-1.5 rounded-full transition", active === i ? "bg-wood" : "bg-white/60 group-hover:bg-white")} />
              </button>
            ))}
          </nav>

          <div aria-hidden className={cn("pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 transition-opacity duration-700", showHint ? "opacity-100" : "opacity-0")}>
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.7)]">Scroll to walk through</span>
            <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}>
              <ChevronDown className="h-5 w-5 text-white/90" />
            </motion.span>
          </div>
          <p className="absolute bottom-5 right-5 z-20 hidden rounded-full bg-black/45 px-3.5 py-1.5 text-[11px] font-semibold text-white/85 backdrop-blur sm:block" aria-live="polite">
            Scroll to walk through · {String(active + 1).padStart(2, "0")} / {String(stages.length).padStart(2, "0")}
          </p>
          <p className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white px-4 py-1.5 text-[11px] font-bold text-ink shadow-soft md:hidden">
            {stages[active].label} · {active + 1}/{stages.length}
          </p>
        </div>
      </div>
    </section>
  );
}
