"use client";
import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { Home, KeyRound, ShieldCheck, Star, type LucideIcon } from "lucide-react";
import { Reveal } from "./Reveal";

export interface HomeStats {
  properties: number;
  completedStays: number;
  partners: number;
  avgRating: number;
  reviewCount?: number;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Counts up when it scrolls into view (docs: animate() single-value). SSR/no-JS shows the final value. */
function Count({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduced = useReducedMotion();
  const fmt = (v: number) => (decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-IN"));

  useEffect(() => {
    if (!inView || reduced || !ref.current) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = fmt(v); },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduced, value]);

  return <span ref={ref}>{fmt(value)}</span>;
}

interface StatItem { icon: LucideIcon; value: number; decimals?: number; suffix?: string; label: string; sub: string }

export default function NumbersStrip({ stats }: { stats: HomeStats }) {
  const items: StatItem[] = [
    { icon: Home, value: stats.properties, label: "Published homes", sub: "Hand-verified, with real photos" },
    { icon: KeyRound, value: stats.completedStays, label: "Completed stays", sub: "Finished stays, paid after checkout" },
    { icon: ShieldCheck, value: stats.partners, label: "Verified partners", sub: "Managers checked before listing" },
    {
      icon: Star, value: stats.avgRating, decimals: 1, suffix: " / 5",
      label: "Average rating",
      sub: stats.reviewCount ? `From ${stats.reviewCount} guest review${stats.reviewCount === 1 ? "" : "s"}` : "From real guest reviews",
    },
  ];

  return (
    <section aria-label="NenyaHome in numbers" className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-4 py-14 sm:px-10 lg:grid-cols-4">
        {items.map((it, i) => (
          <Reveal key={it.label} delay={i * 0.08} className={i > 0 ? "lg:border-l lg:border-white/10 lg:pl-10" : ""}>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-sky">
                <it.icon className="h-5 w-5" aria-hidden />
              </span>
              <p className="text-3xl font-bold tracking-[-0.03em] tabular-nums sm:text-[2.6rem] sm:leading-none">
                <Count value={it.value} decimals={it.decimals} />
                {it.suffix && <span className="text-lg font-semibold text-white/60">{it.suffix}</span>}
              </p>
            </div>
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.14em]">{it.label}</p>
            <p className="mt-1 text-sm text-white/65">{it.sub}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
