"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useMotionValueEvent, useReducedMotion } from "motion/react";
import { ChevronDown, FastForward } from "lucide-react";
import type { TourStage } from "@/lib/data";
import { Reveal } from "./Reveal";

/**
 * Scroll-driven home video tour.
 *
 * The room clips are pre-joined (scripts/make-tour-frames.py) and extracted
 * to still frames under public/tour/{desktop,small}/ with a manifest.json.
 * The canvas tour pins full-screen and draws the frame matching scroll:
 * down = forward, up = back, stop = picture stops. Room name + short text
 * fade in per segment.
 *
 * Fallbacks (same captions): prefers-reduced-motion or a missing/failed
 * manifest renders stacked still photos instead of the canvas.
 */

interface Room { label: string; sub: string; startFrame: number; endFrame: number; poster: string }
interface Manifest { fps: number; frames: number; rooms: Room[] }
type Drawable = ImageBitmap | HTMLImageElement;

const pad = (n: number) => String(n).padStart(4, "0");
const WINDOW = 14; // frames kept decoded around the current one
const EVICT = 24; // beyond this distance a decoded frame is released

function drawCover(ctx: CanvasRenderingContext2D, bmp: Drawable, cw: number, ch: number) {
  const iw = bmp.width, ih = bmp.height;
  if (!iw || !ih) return;
  const ir = iw / ih, cr = cw / ch;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (ir > cr) { sw = ih * cr; sx = (iw - sw) / 2; }
  else { sh = iw / cr; sy = (ih - sh) / 2; }
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, cw, ch);
}

/** Still-photo version: stacked full-height photos with the same captions. */
function StillTour({ manifest, stages }: { manifest: Manifest | null; stages?: TourStage[] }) {
  const items = manifest
    ? manifest.rooms.map((r) => ({ title: r.label, text: r.sub, image: `/tour/${r.poster}` }))
    : (stages ?? []).map((s) => ({ title: s.title, text: s.text, image: s.image }));
  if (!items.length) return null;
  return (
    <section aria-label="Home tour" className="relative" data-testid="video-tour-still">
      {items.map((it, i) => (
        <div key={i} className="relative flex min-h-[88svh] items-end overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={it.image} alt={it.title} className="absolute inset-0 h-full w-full object-cover" loading={i === 0 ? "eager" : "lazy"} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
          <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
            <Reveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/80">
                {String(i + 1).padStart(2, "0")} — Home tour
              </p>
              <h3 className="mt-3 max-w-xl text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">{it.title}</h3>
              <p className="mt-3 max-w-md text-base text-white/85 sm:text-lg">{it.text}</p>
            </Reveal>
          </div>
        </div>
      ))}
    </section>
  );
}

/**
 * Canvas tour. Mounted ONLY once the manifest exists, so the section ref
 * is attached at first render (useScroll needs that).
 */
function CanvasTour({ manifest, small }: { manifest: Manifest; small: boolean }) {
  const { rooms, frames } = manifest;
  const dir = small ? "small" : "desktop";
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef(1);
  const shownRef = useRef(1);
  const cacheRef = useRef(new Map<number, Drawable>());
  const loadingRef = useRef(new Set<number>());
  const deadRef = useRef(new Set<number>());
  const drawnRef = useRef(-1);
  const visibleRef = useRef(false);
  const [activeRoom, setActiveRoom] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  // scroll progress -> target frame + active caption
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    targetRef.current = 1 + p * (frames - 1);
    setProgressPct(p);
    const idx = Math.round(targetRef.current);
    let room = rooms.findIndex((r) => idx >= r.startFrame && idx < r.endFrame);
    if (room < 0) room = idx >= (rooms[rooms.length - 1]?.endFrame ?? Infinity) ? rooms.length - 1 : 0;
    setActiveRoom((prev) => (prev === room ? prev : room));
  });

  const loadFrame = (i: number) => {
    if (i < 1 || i > frames) return;
    if (cacheRef.current.has(i) || loadingRef.current.has(i) || deadRef.current.has(i)) return;
    loadingRef.current.add(i);
    const url = `/tour/${dir}/f${pad(i)}.jpg`;
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(url);
        const blob = await res.blob();
        let bmp: Drawable;
        if ("createImageBitmap" in window) {
          bmp = await createImageBitmap(blob);
        } else {
          bmp = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(url));
            img.src = URL.createObjectURL(blob);
          });
        }
        cacheRef.current.set(i, bmp);
        // evict far-away frames to bound memory
        for (const k of Array.from(cacheRef.current.keys())) {
          if (Math.abs(k - Math.round(targetRef.current)) > EVICT) {
            const old = cacheRef.current.get(k);
            if (old instanceof ImageBitmap) old.close();
            cacheRef.current.delete(k);
          }
        }
      } catch {
        deadRef.current.add(i);
      } finally {
        loadingRef.current.delete(i);
      }
    })();
  };

  // clear decoded frames when the size set changes (rotate/resize across breakpoint)
  useEffect(() => {
    for (const bmp of cacheRef.current.values()) if (bmp instanceof ImageBitmap) bmp.close();
    cacheRef.current.clear();
    deadRef.current.clear();
    drawnRef.current = -1;
    loadFrame(Math.round(targetRef.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dir]);

  // draw loop + visibility
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(2, Math.round(section.clientWidth * dpr));
      const h = Math.max(2, Math.round(section.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawnRef.current = -1; }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(section);
    const io = new IntersectionObserver(([e]) => { visibleRef.current = e.isIntersecting; }, { rootMargin: "60% 0px" });
    io.observe(section);
    loadFrame(1);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visibleRef.current) return;
      shownRef.current += (targetRef.current - shownRef.current) * 0.22;
      const idx = Math.round(shownRef.current);
      loadFrame(idx);
      for (let d = 1; d <= WINDOW; d++) { loadFrame(idx - d); loadFrame(idx + d); }
      if (idx === drawnRef.current) return;
      let bmp: Drawable | undefined = cacheRef.current.get(idx);
      for (let d = 1; !bmp && d <= WINDOW * 2; d++) bmp = cacheRef.current.get(idx - d) ?? cacheRef.current.get(idx + d);
      if (bmp) { drawCover(ctx, bmp, canvas.width, canvas.height); drawnRef.current = idx; }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      for (const bmp of cacheRef.current.values()) if (bmp instanceof ImageBitmap) bmp.close();
      cacheRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames]);

  const skipTour = () => {
    const el = sectionRef.current;
    if (!el) return;
    const y = el.offsetTop + el.offsetHeight + 4;
    const lenis = (window as unknown as { __lenis?: { scrollTo: (t: number) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const heightVh = rooms.length * 115 + 60;
  return (
    <section
      ref={sectionRef}
      aria-label="Scroll through the home"
      data-testid="video-tour"
      className="relative"
      style={{ height: `${heightVh}dvh` }}
    >
      <div className="sticky top-0 h-dvh overflow-hidden bg-ink">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" data-testid="tour-canvas" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-20 sm:px-8 sm:pt-24">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/85">Step inside</p>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/85 tabular-nums">
            {String(activeRoom + 1).padStart(2, "0")} / {String(rooms.length).padStart(2, "0")}
          </p>
        </div>
        <div className="absolute inset-x-5 top-28 h-px bg-white/25 sm:inset-x-8" aria-hidden="true">
          <div className="h-full bg-white transition-[width] duration-150 ease-out" style={{ width: `${Math.round(progressPct * 100)}%` }} />
        </div>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-24 sm:px-8 sm:pb-28">
          <div className="relative mx-auto max-w-6xl">
            {rooms.map((r, i) => (
              <div
                key={r.label}
                aria-hidden={i !== activeRoom}
                className={`transition-all duration-700 ease-out ${i === activeRoom ? "relative translate-y-0 opacity-100" : "pointer-events-none absolute inset-x-0 top-0 translate-y-6 opacity-0"}`}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/80">
                  {String(i + 1).padStart(2, "0")} — {r.label}
                </p>
                <h3 className="mt-3 text-4xl font-bold tracking-[-0.03em] text-white sm:text-6xl">{r.label}</h3>
                <p className="mt-3 max-w-md text-base text-white/85 sm:text-lg">{r.sub}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col gap-3 sm:flex" aria-hidden="true">
          {rooms.map((r, i) => (
            <span key={r.label} className={`block rounded-full transition-all duration-500 ${i === activeRoom ? "h-8 w-1.5 bg-white" : "h-1.5 w-1.5 bg-white/40"}`} />
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-5 pb-6 sm:px-8">
          <p className={`flex items-center gap-2 text-sm font-medium text-white/85 transition-opacity duration-500 ${progressPct < 0.02 ? "opacity-100" : "opacity-0"}`}>
            Scroll to step inside
            <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}>
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </p>
          <button
            type="button"
            onClick={skipTour}
            className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/40 bg-black/30 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-black/50"
          >
            Skip tour <FastForward className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

export default function VideoTour({ stages }: { stages?: TourStage[] }) {
  const reduced = useReducedMotion();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [settled, setSettled] = useState(false); // manifest fetch finished (ok or not)
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const pickSmall = () => setSmall(mq.matches || !!conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || ""));
    pickSmall();
    mq.addEventListener?.("change", pickSmall);
    let alive = true;
    fetch("/tour/manifest.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((m: Manifest) => { if (alive) { setManifest(m); setSettled(true); } })
      .catch(() => { if (alive) setSettled(true); });
    return () => { alive = false; mq.removeEventListener?.("change", pickSmall); };
  }, []);

  if (reduced || (settled && !manifest)) return <StillTour manifest={manifest} stages={stages} />;
  if (!manifest) return <div className="h-dvh bg-ink" aria-hidden="true" data-testid="video-tour-loading" />;
  return <CanvasTour manifest={manifest} small={small} />;
}
