"use client";
import { useRef, useEffect, useState } from "react";
import Image from "next/image";
import { motion, useScroll, useSpring, useTransform, useReducedMotion, type MotionValue } from "motion/react";
import { SectionHeading } from "./HomeSections";

interface LifeItem { image: string; caption: string }

/** A single parallax card: image drifts between -8% and 8% as the section scrolls. */
function ParallaxCard({ item, progress, index }: { item: LifeItem; progress: MotionValue<number>; index: number }) {
  const y = useTransform(progress, [0, 1], ["-8%", "8%"]);
  return (
    <figure className="relative h-full w-[280px] shrink-0 overflow-hidden rounded-[24px] bg-mist shadow-lift ring-1 ring-black/5 sm:w-[340px]">
      <motion.div style={{ y }} className="absolute -inset-y-[12%] inset-x-0">
        <Image src={item.image} alt="" fill sizes="(max-width: 640px) 280px, 340px" className="object-cover" loading="lazy" />
      </motion.div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
      <figcaption className="absolute inset-x-0 bottom-0 p-5 text-white">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">0{index + 1}</span>
        <span className="mt-1 block text-base font-bold leading-snug">{item.caption}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Life at NenyaHome: horizontal gallery driven by vertical scroll.
 * Desktop sticks the section while the strip translates; on mobile and
 * with reduced motion it falls back to a native snap-scroll row.
 */
export default function LifeGallery({ items }: { items: LifeItem[] }) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const measure = () => {
      const strip = stripRef.current; if (!strip) return;
      const viewport = strip.parentElement?.clientWidth || window.innerWidth;
      setTravel(Math.max(0, strip.scrollWidth - viewport));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stripRef.current) ro.observe(stripRef.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [reduced]);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.4 });
  const x = useTransform(smooth, [0, 1], [0, -travel]);
  const progressScaleX = useTransform(smooth, [0, 1], [0.02, 1]);

  if (!items?.length) return null;

  /* Reduced motion / no JS fallback: simple native horizontal scroll with snap. */
  if (reduced) {
    return (
      <section className="bg-white px-4 py-20 sm:px-10 sm:py-24" aria-label="Life at NenyaHome">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Life at NenyaHome" title="Moments that feel like home" sub="Slow mornings, loud dinners, quiet gardens — the everyday magic inside our homes." />
          <div className="mt-12 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((it, i) => (
              <figure key={i} className="relative h-[380px] w-[280px] shrink-0 snap-center overflow-hidden rounded-[24px] bg-mist sm:w-[340px]">
                <Image src={it.image} alt="" fill sizes="(max-width: 640px) 280px, 340px" className="object-cover" loading="lazy" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                <figcaption className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">0{i + 1}</span>
                  <span className="mt-1 block text-base font-bold leading-snug">{it.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative bg-white sm:h-[340vh]" aria-label="Life at NenyaHome">
      <div className="sm:sticky sm:top-0 sm:flex sm:h-screen sm:flex-col sm:justify-center">
        <div className="px-4 pt-20 sm:px-10 sm:pt-0">
          <div className="mx-auto max-w-7xl">
            <SectionHeading eyebrow="Life at NenyaHome" title="Moments that feel like home" sub="Keep scrolling — slow mornings, loud dinners, quiet gardens." />
          </div>
        </div>

        {/* Desktop: scroll-driven strip. Mobile: native snap scroll. */}
        <div className="mt-10 sm:mt-14">
          <div className="hidden sm:block">
            <motion.div ref={stripRef} style={{ x }} className="flex w-max gap-5 px-10 will-change-transform">
              {items.map((it, i) => (
                <div key={i} className="h-[420px] shrink-0">
                  <ParallaxCard item={it} progress={scrollYProgress} index={i} />
                </div>
              ))}
              <div className="w-6 shrink-0" aria-hidden />
            </motion.div>
          </div>

          <div className="flex gap-4 overflow-x-auto px-4 pb-6 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden">
            {items.map((it, i) => (
              <figure key={i} className="relative h-[340px] w-[260px] shrink-0 snap-center overflow-hidden rounded-[24px] bg-mist ring-1 ring-black/5">
                <Image src={it.image} alt="" fill sizes="260px" className="object-cover" loading="lazy" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">0{i + 1}</span>
                  <span className="mt-1 block text-base font-bold leading-snug">{it.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="hidden px-10 pt-8 sm:block" aria-hidden>
          <div className="mx-auto max-w-7xl">
            <div className="h-[3px] overflow-hidden rounded-full bg-black/10">
              <motion.div style={{ scaleX: progressScaleX }} className="h-full w-full origin-left rounded-full bg-wood" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
