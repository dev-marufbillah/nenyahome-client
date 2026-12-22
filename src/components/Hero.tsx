"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { Facebook, Instagram, ArrowRight, ArrowUpRight, Sparkle, KeyRound, Star } from "lucide-react";
import XIcon from "./XIcon";
import type { PropertyRec, HeroCaption } from "@/lib/data";
import { formatBDT, cn } from "@/lib/utils";
import { Button } from "./ui/button";

/** Short text-scramble reveal for hologram titles (transform/opacity-safe, skipped when reduced). */
function Scramble({ text, enabled }: { text: string; enabled: boolean }) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!enabled) { setOut(text); return; }
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/";
    let frame = 0;
    const total = 12;
    const id = setInterval(() => {
      frame += 1;
      const done = Math.floor((frame / total) * text.length);
      setOut(text.split("").map((ch, i) => (i < done || ch === " ") ? ch : chars[Math.floor(Math.random() * chars.length)]).join(""));
      if (frame >= total) { setOut(text); clearInterval(id); }
    }, 24);
    return () => clearInterval(id);
  }, [text, enabled]);
  return <>{out}</>;
}

interface HeroProps {
  image: string;
  badgeCount: string;
  stat: string;
  featured?: PropertyRec;
  thumbs: string[];
  video?: { poster: string; desktop: string; mobile: string };
  captions?: HeroCaption[];
}

/**
 * Pixel-faithful to the reference: sky-blue frame + large white rounded
 * canvas, dark trapezoid notch (in Navbar, fixed over the canvas top),
 * dot-separated keywords, giant tight wordmark overlapped by the house
 * photo, floating pill, social row + overlapping thumbnails, and two
 * floating stat/feature cards bottom-right.
 */
export default function Hero({ image, badgeCount, stat, featured, thumbs, video, captions = [] }: HeroProps) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetRef = useRef(0);
  const curRef = useRef(0);
  const capRef = useRef(0);
  const readyRef = useRef(false);
  const [activeCap, setActiveCap] = useState(0);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [hardFallback, setHardFallback] = useState(false);
  const videoEnabled = Boolean(video?.desktop && video?.poster);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    targetRef.current = v;
    const idx = captions.findIndex((c) => v >= c.start && v < c.end);
    const next = idx === -1 ? (v >= 1 && captions.length ? captions.length - 1 : capRef.current) : idx;
    if (next !== capRef.current) { capRef.current = next; setActiveCap(next); }
  });

  // Choose the file for this viewport; never block: slow/failing video -> poster fallback.
  useEffect(() => {
    if (!videoEnabled || reduced) return;
    setVideoSrc(window.innerWidth < 768 && video?.mobile ? video.mobile : (video?.desktop ?? null));
    const t = window.setTimeout(() => { if (!readyRef.current) setHardFallback(true); }, 6000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoEnabled, reduced]);

  // Lerp-smoothed scrub: seek only when the previous seek finished and the step is meaningful.
  useEffect(() => {
    if (!videoSrc || reduced || hardFallback) return;
    let raf = 0;
    const loop = () => {
      const vid = videoRef.current;
      if (vid && vid.duration > 0 && vid.readyState >= 1) {
        const target = targetRef.current * vid.duration;
        curRef.current += (target - curRef.current) * 0.14;
        if (Math.abs(target - curRef.current) < 0.02) curRef.current = target;
        if (!vid.seeking && vid.readyState >= 2 && Math.abs(curRef.current - vid.currentTime) > 0.035) {
          try { vid.currentTime = curRef.current; } catch { /* seek not ready yet */ }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [videoSrc, reduced, hardFallback]);

  const scrubActive = videoEnabled && !reduced && !hardFallback;
  const cap = captions[activeCap];
  const jumpTo = (i: number) => {
    const sec = sectionRef.current; if (!sec) return;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const y = top + (sec.offsetHeight - window.innerHeight) * Math.min(0.999, captions[i].start + 0.002);
    const l = (window as unknown as { __lenis?: { scrollTo: (v: number) => void } }).__lenis;
    if (l?.scrollTo) l.scrollTo(y); else window.scrollTo({ top: y, behavior: "smooth" });
  };
  return (
    <section ref={sectionRef} className={cn("relative bg-skyframe px-3 pt-3 sm:px-6 sm:pt-5", scrubActive && "h-[340vh] lg:h-[480vh]")} aria-label="NenyaHome hero">
      <div className={scrubActive ? "sticky top-0 flex h-[100svh] flex-col" : undefined}>
      <div className={cn("relative mx-auto max-w-[1600px] overflow-hidden rounded-[36px] bg-white px-4 pb-14 pt-28 sm:px-8 sm:pt-32 lg:px-12", scrubActive && "flex h-full flex-col pt-20 sm:pt-24")}>
        {/* Assembling house line illustration (decorative, right of keywords) */}
        <svg className="pointer-events-none absolute right-6 top-24 hidden h-16 w-24 text-ink/15 lg:block" viewBox="0 0 120 70" fill="none" aria-hidden>
          <motion.path d="M8 38 60 8l52 30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: "easeInOut", delay: 0.6 }} />
          <motion.path d="M24 34v28h72V34" stroke="currentColor" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: "easeInOut", delay: 1 }} />
        </svg>

        <motion.p
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }}
          className="text-center text-[10px] font-semibold uppercase tracking-[0.32em] text-neutral-400 sm:text-[11px]"
        >
          Verified Homes&nbsp;&nbsp;•&nbsp;&nbsp;Fixed Pricing&nbsp;&nbsp;•&nbsp;&nbsp;Pay After Your Stay
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 70, damping: 18, delay: 0.25 }}
          className="mt-2 text-center text-[clamp(3rem,12.8vw,12rem)] font-semibold leading-[0.9] tracking-[-0.055em] text-ink"
        >
          NenyaHome
        </motion.h1>

        {/* Social row + overlapping thumbnails (left, as in reference) */}
        <motion.div
          initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, duration: 0.6 }}
          className="relative z-20 mt-3 flex items-center justify-between px-1 sm:px-3"
          aria-label="Follow NenyaHome"
        >
          <div className="flex items-center gap-2">
            {[
              { label: "Facebook", Icon: Facebook },
              { label: "Instagram", Icon: Instagram },
              { label: "X", Icon: XIcon },
            ].map(({ label, Icon }) => (
              <a key={label} href="#" aria-label={`NenyaHome on ${label}`} className="grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-soft ring-1 ring-black/10 transition hover:bg-ink hover:text-white">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
          <div className="hidden items-center sm:flex" aria-hidden>
            {thumbs.slice(0, 4).map((t, i) => (
              <span key={i} className="-ml-3 overflow-hidden rounded-full shadow-soft ring-2 ring-white first:ml-0" style={{ zIndex: 4 - i }}>
                <Image src={t} alt="" width={44} height={44} className="h-11 w-11 object-cover" />
              </span>
            ))}
            <span className="-ml-3 grid h-11 w-11 place-items-center rounded-full bg-wood text-[11px] font-bold text-white ring-2 ring-white">{badgeCount}</span>
          </div>
          <p className="hidden items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-[12px] font-semibold text-ink/70 shadow-soft backdrop-blur md:flex">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Loved by families in Dhaka, Sylhet &amp; beyond
          </p>
        </motion.div>

        {/* House photo overlapping the lower half of the wordmark */}
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 60, damping: 17, delay: 0.45 }}
          className={cn("relative z-10 mx-auto mt-[calc(clamp(3rem,12.8vw,12rem)*-0.36)] max-w-[1400px]", scrubActive && "flex min-h-0 w-full flex-1 flex-col")}
        >
          <div className={cn("relative overflow-hidden rounded-[28px] shadow-lift", scrubActive ? "min-h-[240px] flex-1" : "aspect-[4/3] sm:aspect-[21/10]")}>
            <Image src={videoEnabled ? (video?.poster || image) : image} alt="Modern NenyaHome villa with pool and garden at sunset" fill priority sizes="100vw" className="object-cover" />
            {videoSrc && !hardFallback && (
              <video
                ref={videoRef}
                src={videoSrc}
                poster={video?.poster}
                muted
                playsInline
                preload="auto"
                aria-hidden
                tabIndex={-1}
                onCanPlay={() => { readyRef.current = true; setVideoReady(true); }}
                onError={() => setHardFallback(true)}
                className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", videoReady ? "opacity-100" : "opacity-0")}
              />
            )}
            {/* Floating pill */}
            <motion.div
              initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05, duration: 0.55 }}
              className={cn("absolute left-3 top-16 flex max-w-[178px] items-start gap-2 rounded-[18px] bg-white/95 px-3 py-2.5 shadow-soft backdrop-blur sm:left-6 sm:top-24 sm:max-w-[290px] sm:rounded-full sm:px-4 sm:py-3", scrubActive && "sm:top-14")}
            >
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 9, repeat: Infinity, ease: "linear" }} className="mt-0.5 shrink-0 text-wood" aria-hidden>
                <Sparkle className="h-4 w-4 fill-current" />
              </motion.span>
              <p className="text-[9px] font-bold uppercase leading-relaxed tracking-wide text-ink sm:text-[11px]">
                Dedicated to personalized service<span className="hidden sm:inline">, finding the perfect home for your family</span><span className="sm:hidden"> for your family</span>.
              </p>
            </motion.div>

            {scrubActive && cap && (
              <>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`dot-${activeCap}`}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="pointer-events-none absolute z-20"
                    style={{ left: `${cap.dotX}%`, top: `${cap.dotY}%` }}
                    aria-hidden
                  >
                    <span className="absolute -left-14 top-1/2 hidden h-px w-12 -translate-y-1/2 bg-gradient-to-l from-white/90 to-transparent sm:block" />
                    <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_4px_rgba(169,203,229,0.55)]" />
                    <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-skyframe/70" />
                  </motion.div>
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`cap-${activeCap}`}
                    role="status"
                    aria-label={`${activeCap + 1} of ${captions.length}: ${cap.title}. ${cap.text}`}
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-3 bottom-3 z-20 overflow-hidden rounded-[18px] border border-white/60 bg-white/80 p-4 shadow-lift backdrop-blur-sm sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-[330px] sm:p-5"
                  >
                    <span aria-hidden className="absolute left-0 top-0 h-3.5 w-3.5 border-l-2 border-t-2 border-wood" />
                    <span aria-hidden className="absolute right-0 top-0 h-3.5 w-3.5 border-r-2 border-t-2 border-wood" />
                    <span aria-hidden className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-wood" />
                    <span aria-hidden className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-wood" />
                    <span aria-hidden className="nh-scanline" />
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[11px] font-bold tracking-[0.25em] text-wood">{String(activeCap + 1).padStart(2, "0")}</span>
                      <span className="text-base font-bold text-ink sm:text-lg"><Scramble text={cap.title} enabled={!reduced} /></span>
                    </p>
                    <p className="mt-1 text-sm leading-snug text-ink/75">{cap.text}</p>
                  </motion.div>
                </AnimatePresence>

                <div className="absolute right-3 top-3 z-20 flex items-center gap-2 sm:bottom-5 sm:right-5 sm:top-auto">
                  <span className="rounded-full bg-ink/50 px-2.5 py-1 text-[11px] font-bold tracking-widest text-white backdrop-blur-sm" aria-label={`Step ${activeCap + 1} of ${captions.length}`}>
                    {String(activeCap + 1).padStart(2, "0")} / {String(captions.length).padStart(2, "0")}
                  </span>
                  <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label="Video moments">
                    {captions.map((c, i) => (
                      <button
                        key={c.title}
                        type="button"
                        role="tab"
                        aria-selected={i === activeCap}
                        aria-label={`Go to: ${c.title}`}
                        onClick={() => jumpTo(i)}
                        className={cn("h-[3px] rounded-full bg-white/50 transition-all duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", i === activeCap ? "w-8 bg-wood" : "w-4 hover:bg-white/80")}
                      />
                    ))}
                  </div>
                </div>
                <style>{`@keyframes nh-scan{0%{transform:translateY(-3rem)}100%{transform:translateY(9rem)}}.nh-scanline{position:absolute;left:0;right:0;top:0;height:2.5rem;background:linear-gradient(to bottom,transparent,rgba(138,79,36,.16),transparent);animation:nh-scan .9s ease-out 1;pointer-events:none}`}</style>
              </>
            )}
          </div>

          {/* Floating cards bottom-right */}
          <div className="absolute -bottom-6 right-2 flex items-end gap-3 sm:-bottom-8 sm:right-6">
            <motion.div
              whileHover={{ y: -6, rotate: -1.2 }}
              transition={{ type: "spring", stiffness: 220, damping: 16 }}
              className="hidden w-44 rounded-[24px] bg-white p-4 shadow-lift ring-1 ring-black/5 sm:block"
            >
              <p className="text-2xl font-bold tracking-tight text-ink">{badgeCount}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-neutral-500">verified stays with transparent fixed pricing</p>
              <div className="mt-3 flex -space-x-2" aria-hidden>
                {["AR", "SA", "TH", "NU"].map((ini, i) => (
                  <span key={ini} className="grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold text-white ring-2 ring-white" style={{ background: ["#8A4F24", "#111111", "#A9CBE5", "#5B7A99"][i], color: i === 2 ? "#111" : "#fff" }}>{ini}</span>
                ))}
              </div>
            </motion.div>

            {featured && (
              <motion.div whileHover={{ y: -6, rotate: 1.2 }} transition={{ type: "spring", stiffness: 220, damping: 16 }} className="w-[8.5rem] overflow-hidden rounded-[22px] bg-white shadow-lift ring-1 ring-black/5 sm:w-40 sm:rounded-[24px]">
                <div className="relative h-20 sm:h-24">
                  <Image src={featured.images[0]} alt={featured.name} fill sizes="160px" className="object-cover" />
                </div>
                <div className="p-3">
                  <p className="text-xl font-bold leading-none text-ink">{stat}</p>
                  <p className="mt-1 line-clamp-1 text-[11px] font-semibold text-neutral-600">{featured.name}</p>
                  <p className="text-[11px] text-neutral-400">{formatBDT(featured.pricePerNight)}/night</p>
                  <Link href={`/properties/${featured.id}`} aria-label={`View featured property ${featured.name}`} className="mt-2 grid h-9 w-9 place-items-center rounded-full bg-ink text-white transition hover:bg-wood">
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {reduced && captions.length > 0 && (
          <ol className="relative z-10 mx-auto mt-14 grid max-w-4xl gap-3 px-2 text-left sm:grid-cols-2" aria-label="Home tour highlights">
            {captions.map((c, i) => (
              <li key={c.title} className="rounded-[18px] bg-mist p-4">
                <p className="text-[11px] font-bold tracking-[0.25em] text-wood">{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-1 font-bold text-ink">{c.title}</p>
                <p className="text-sm text-neutral-600">{c.text}</p>
              </li>
            ))}
          </ol>
        )}

        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7 }}
          className={cn("relative z-10 mx-auto mt-20 flex max-w-3xl flex-col items-center px-2 text-center sm:mt-24", scrubActive && "mt-6 sm:mt-8")}
        >
          <p className="text-balance text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-xl">
            Find the perfect home for your family — verified partners, transparent fixed prices.
          </p>
          <p className={cn("mt-2 max-w-xl text-sm leading-relaxed text-neutral-500 sm:text-[15px]", scrubActive && "hidden sm:block")}>
            Explore apartments, villas and family homes across Bangladesh, book in minutes, and pay the full
            amount only after your stay is completed. No negotiation. No surprises.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="default" size="lg" className="group">
              <Link href="/properties">Explore Properties <ArrowRight className="transition-transform group-hover:translate-x-1" /></Link>
            </Button>
            <Button asChild variant="wood" size="lg">
              <Link href="/become-partner"><KeyRound /> Become a Property Partner</Link>
            </Button>
          </div>
        </motion.div>


        {/* Subtle angled cut along the bottom edge, like the reference canvas */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-skyframe [clip-path:polygon(0_100%,100%_100%,100%_55%,72%_0,34%_38%,0_68%)] opacity-0" />
      </div>
      </div>
    </section>
  );
}
