"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { Facebook, Instagram, Twitter, ArrowRight, ArrowUpRight, Sparkle, KeyRound, Star } from "lucide-react";
import type { PropertyRec } from "@/lib/data";
import { formatBDT } from "@/lib/utils";
import { Button } from "./ui/button";

interface HeroProps {
  image: string;
  badgeCount: string;
  stat: string;
  featured?: PropertyRec;
  thumbs: string[];
}

/**
 * Pixel-faithful to the reference: sky-blue frame + large white rounded
 * canvas, dark trapezoid notch (in Navbar, fixed over the canvas top),
 * dot-separated keywords, giant tight wordmark overlapped by the house
 * photo, floating pill, social row + overlapping thumbnails, and two
 * floating stat/feature cards bottom-right.
 */
export default function Hero({ image, badgeCount, stat, featured, thumbs }: HeroProps) {
  return (
    <section className="bg-skyframe px-3 pt-3 sm:px-6 sm:pt-5" aria-label="NenyaHome hero">
      <div className="relative mx-auto max-w-[1600px] overflow-hidden rounded-[36px] bg-white px-4 pb-14 pt-28 sm:px-8 sm:pt-32 lg:px-12">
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
              { label: "X", Icon: Twitter },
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
          className="relative z-10 mx-auto mt-[calc(clamp(3rem,12.8vw,12rem)*-0.36)] max-w-[1400px]"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] shadow-lift sm:aspect-[21/10]">
            <Image src={image} alt="Modern NenyaHome villa with a wide wooden canopy and glass facade" fill priority sizes="100vw" className="object-cover" />
            {/* Floating pill */}
            <motion.div
              initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05, duration: 0.55 }}
              className="absolute left-3 top-16 flex max-w-[178px] items-start gap-2 rounded-[18px] bg-white/95 px-3 py-2.5 shadow-soft backdrop-blur sm:left-6 sm:top-24 sm:max-w-[290px] sm:rounded-full sm:px-4 sm:py-3"
            >
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 9, repeat: Infinity, ease: "linear" }} className="mt-0.5 shrink-0 text-wood" aria-hidden>
                <Sparkle className="h-4 w-4 fill-current" />
              </motion.span>
              <p className="text-[9px] font-bold uppercase leading-relaxed tracking-wide text-ink sm:text-[11px]">
                Dedicated to personalized service<span className="hidden sm:inline">, finding the perfect home for your family</span><span className="sm:hidden"> for your family</span>.
              </p>
            </motion.div>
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

        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7 }}
          className="relative z-10 mx-auto mt-20 flex max-w-3xl flex-col items-center px-2 text-center sm:mt-24"
        >
          <p className="text-balance text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-xl">
            Find the perfect home for your family — verified partners, transparent fixed prices.
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500 sm:text-[15px]">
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
    </section>
  );
}
