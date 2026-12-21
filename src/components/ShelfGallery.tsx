"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X, ArrowUpRight, BedDouble, Bath, Users, MapPin, CalendarCheck } from "lucide-react";
import type { PropertyRec } from "@/lib/data";
import { formatBDT } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";
import { Button } from "./ui/button";

function PlantDecor() {
  return (
    <svg viewBox="0 0 48 64" className="h-14 w-10 shrink-0 self-end sm:h-16" aria-hidden>
      <path d="M24 46c0-14-2-22-10-30M24 46c0-16 2-26 12-34M24 46c1-12-4-20-12-24M24 46c0-10 6-16 13-19" stroke="#5B7A99" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <ellipse cx="13" cy="15" rx="7" ry="4.5" fill="#7FA88B" transform="rotate(-28 13 15)" />
      <ellipse cx="37" cy="11" rx="7" ry="4.5" fill="#7FA88B" transform="rotate(24 37 11)" />
      <ellipse cx="24" cy="26" rx="6.5" ry="4" fill="#8A4F24" transform="rotate(-8 24 26)" />
      <path d="M14 46h20l-3 14H17z" fill="#8A4F24" />
    </svg>
  );
}
function LampDecor() {
  return (
    <svg viewBox="0 0 48 64" className="hidden h-14 w-10 shrink-0 self-end sm:block sm:h-16" aria-hidden>
      <path d="M14 20h20l4 14H10z" fill="#111111" />
      <rect x="22.5" y="34" width="3" height="18" fill="#111111" />
      <path d="M14 56h20" stroke="#111111" strokeWidth="4" strokeLinecap="round" />
      <circle cx="24" cy="27" r="3.5" fill="#FACC15" />
    </svg>
  );
}
function BooksDecor() {
  return (
    <svg viewBox="0 0 56 64" className="hidden h-12 w-12 shrink-0 self-end lg:block" aria-hidden>
      <rect x="6" y="18" width="9" height="36" rx="2" fill="#8A4F24" />
      <rect x="17" y="12" width="9" height="42" rx="2" fill="#111111" />
      <rect x="28" y="20" width="9" height="34" rx="2" fill="#A9CBE5" />
      <rect x="39" y="26" width="8" height="28" rx="2" fill="#8A4F24" transform="rotate(10 43 40)" />
    </svg>
  );
}

function ShelfFrame({ property, index, onOpen }: { property: PropertyRec; index: number; onOpen: (p: PropertyRec, trigger: HTMLElement) => void }) {
  const reduced = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const widths = ["w-40 sm:w-52 lg:w-56", "w-36 sm:w-44 lg:w-48", "w-44 sm:w-60 lg:w-64", "w-36 sm:w-48 lg:w-52"];
  const fromX = [-70, 60, 0, 70][index % 4];
  const initial = reduced ? { opacity: 0 } : { opacity: 0, x: fromX, y: index % 2 === 0 ? 56 : 24, scale: 0.88 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 120, damping: 15, mass: 0.9, delay: (index % 4) * 0.1 }}
      className="shrink-0 snap-center"
      style={{ perspective: 800 }}
    >
      <motion.button
        type="button"
        layoutId={`shelf-frame-${property.id}`}
        aria-label={`Take ${property.name} off the shelf — view details`}
        onClick={(e) => onOpen(property, e.currentTarget)}
        onMouseMove={(e) => {
          if (reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          setTilt({ x: py * -7, y: px * 9 });
        }}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        animate={{ rotateX: tilt.x, rotateY: tilt.y, y: tilt.x === 0 && tilt.y === 0 ? 0 : -6 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className={cn("group block rounded-[18px] bg-white p-2 pb-3 text-left shadow-lift ring-1 ring-black/10 transition-shadow hover:shadow-[0_36px_70px_-18px_rgba(17,17,17,0.4)]", widths[index % 4])}
      >
        <span className="relative block aspect-[4/3] overflow-hidden rounded-[12px] bg-mist">
          <Image src={property.images[0]} alt={`${property.name} in ${property.location}`} fill sizes="(max-width:640px) 180px, 260px" className="object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        </span>
        <span className="block px-1.5 pt-2.5">
          <span className="block truncate text-[13px] font-bold leading-tight text-ink">{property.name}</span>
          <span className="mt-0.5 block text-[12px] font-semibold text-wood">{formatBDT(property.pricePerNight)}<span className="font-normal text-neutral-400"> /night · {property.location.split(",")[0]}</span></span>
        </span>
      </motion.button>
    </motion.div>
  );
}

export default function ShelfGallery({ properties, loading = false }: { properties: PropertyRec[]; loading?: boolean }) {
  const [selected, setSelected] = useState<PropertyRec | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const triggerRef = useRef<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const open = useCallback((p: PropertyRec, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setSelected(p); setImgIdx(0);
  }, []);
  const close = useCallback(() => {
    setSelected(null);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!selected) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab" && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex]:not([tabindex='-1'])");
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [selected, close]);

  const shelves: PropertyRec[][] = [];
  const frameProps = properties.slice(0, 12);
  for (let i = 0; i < frameProps.length; i += 3) shelves.push(frameProps.slice(i, i + 3));

  return (
    <section className="overflow-hidden bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Our properties shelf gallery">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">Our Properties · The Shelf</p>
          <h2 className="mt-3 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">
            Take a home off the shelf
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-neutral-500">
            Real published NenyaHomes from our partners — framed, priced, and ready. Tap any frame to lift it off the shelf and take a closer look.
          </p>
        </Reveal>

        {loading ? (
          <div className="mt-14 space-y-14" aria-label="Loading properties">
            {[0, 1].map((r) => (
              <div key={r}>
                <div className="flex justify-center gap-5">
                  {[0, 1, 2].map((c) => <div key={c} className="h-44 w-48 animate-pulse rounded-[18px] bg-mist" />)}
                </div>
                <div className="shelf-plank mx-auto mt-5 h-4 max-w-4xl rounded-full opacity-60" />
              </div>
            ))}
          </div>
        ) : frameProps.length === 0 ? (
          <div className="mx-auto mt-14 max-w-lg rounded-[28px] bg-mist p-10 text-center">
            <p className="text-lg font-bold text-ink">The shelf is being polished</p>
            <p className="mt-2 text-sm text-neutral-500">No published properties yet. Check back soon — verified partners are listing new homes every week.</p>
            <Button asChild className="mt-5"><Link href="/properties">Browse Properties</Link></Button>
          </div>
        ) : (
          <div className="mt-14 space-y-12 sm:space-y-16">
            {shelves.map((shelf, si) => (
              <div key={si} className="relative">
                <div className="no-scrollbar flex snap-x snap-mandatory items-end gap-4 overflow-x-auto px-2 pb-2 pt-4 sm:justify-center sm:gap-6 lg:overflow-visible">
                  {si % 3 === 0 && <PlantDecor />}
                  {shelf.map((p, i) => <ShelfFrame key={p.id} property={p} index={si * 3 + i} onOpen={open} />)}
                  {si % 3 === 1 && <LampDecor />}
                  {si % 3 === 2 && <BooksDecor />}
                </div>
                <div aria-hidden className="shelf-plank relative z-0 mx-1 h-4 rounded-full sm:mx-6" />
                <div aria-hidden className="mx-10 h-3 rounded-[100%] bg-black/15 blur-md sm:mx-16" />
              </div>
            ))}
          </div>
        )}

        <Reveal className="mt-14 text-center">
          <Button asChild variant="default" size="lg">
            <Link href="/properties">View all properties <ArrowUpRight /></Link>
          </Button>
        </Reveal>
      </div>

      {/* Lifted-off-the-shelf modal with shared-element transition */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-[110] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) close(); }}
            role="dialog" aria-modal="true" aria-label={`${selected.name} details`}
          >
            <motion.div
              ref={modalRef}
              layoutId={`shelf-frame-${selected.id}`}
              transition={{ type: "spring", stiffness: 170, damping: 24 }}
              className="relative max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-t-[32px] bg-white p-4 shadow-lift sm:rounded-[32px] sm:p-6"
            >
              <button ref={closeRef} type="button" onClick={close} aria-label="Close preview" className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-ink text-white shadow-soft transition hover:bg-wood">
                <X className="h-5 w-5" />
              </button>
              <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] bg-mist">
                <Image src={selected.images[imgIdx] || selected.images[0]} alt={`${selected.name} — photo ${imgIdx + 1}`} fill priority sizes="(max-width:768px) 100vw, 760px" className="object-cover" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-bold text-ink shadow-soft">{formatBDT(selected.pricePerNight)} /night</span>
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Property photos">
                {selected.images.map((src, i) => (
                  <button key={i} type="button" role="tab" aria-selected={imgIdx === i} onClick={() => setImgIdx(i)} aria-label={`Photo ${i + 1}`} className={cn("relative h-16 w-24 shrink-0 overflow-hidden rounded-[14px] ring-2 transition", imgIdx === i ? "ring-wood" : "ring-transparent opacity-70 hover:opacity-100")}>
                    <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-wood"><MapPin className="h-4 w-4" /> {selected.location} · {selected.category}</p>
                  <h3 className="mt-1 text-3xl font-bold tracking-[-0.03em] text-ink">{selected.name}</h3>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-neutral-600">{selected.description}</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: Users, label: "Sleeps", value: `${selected.maxGuests} guests` },
                  { icon: BedDouble, label: "Bedrooms", value: `${selected.bedrooms} rooms` },
                  { icon: Bath, label: "Bathrooms", value: `${selected.bathrooms}` },
                  { icon: CalendarCheck, label: "Minimum stay", value: `${selected.minNights} night(s)` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-[18px] bg-mist p-3.5">
                    <Icon className="h-5 w-5 text-wood" />
                    <dt className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{label}</dt>
                    <dd className="text-sm font-bold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="outline" size="lg" className="flex-1"><Link href={`/properties/${selected.id}`}>View Details</Link></Button>
                <Button asChild variant="wood" size="lg" className="flex-1"><Link href={`/properties/${selected.id}#book`}>Book This Property</Link></Button>
              </div>
              <p className="mt-3 text-center text-xs text-neutral-400">Fixed price · pay only after your stay is completed · Test mode payments</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
