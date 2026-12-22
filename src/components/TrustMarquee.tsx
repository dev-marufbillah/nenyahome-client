"use client";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Slow infinite trust marquee: points duplicated for a seamless loop,
 * pauses on hover/focus, static under reduced motion (no animation).
 */
export default function TrustMarquee({ points }: { points: string[] }) {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const clean = (points || []).filter(Boolean);
  if (!clean.length) return null;
  const doubled = [...clean, ...clean];

  return (
    <section aria-label="Why guests trust NenyaHome" className="overflow-hidden border-y border-black/8 bg-ink py-6">
      <p className="sr-only">{clean.join(". ")}</p>
      <div
        className="flex w-max items-center gap-10 pr-10 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]"
        style={{
          animation: reduced || paused ? undefined : "nh-marquee 42s linear infinite",
          animationPlayState: paused ? "paused" : undefined,
        }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        aria-hidden
      >
        {doubled.map((p, i) => (
          <span key={i} className="flex shrink-0 items-center gap-3 whitespace-nowrap text-sm font-bold uppercase tracking-[0.18em] text-white/90">
            <ShieldCheck className="h-4 w-4 text-wood-light" aria-hidden />
            {p}
          </span>
        ))}
      </div>
      <style>{`@keyframes nh-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </section>
  );
}
