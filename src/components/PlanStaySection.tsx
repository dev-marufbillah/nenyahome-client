"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion, useScroll } from "motion/react";
import { ArrowRight, CalendarDays, Eraser } from "lucide-react";
import CalendarFlip, { type DateRange } from "./CalendarFlip";
import { Reveal } from "./Reveal";
import { Button } from "./ui/button";
import { apiFetch } from "@/lib/api";
import { seedBookings, properties as seedProperties } from "@/lib/data";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "nh-plan-dates";
const BLOCKING = new Set(["confirmed", "preparation", "in_progress"]);

function todayLocalISO(): string {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())).toISOString().slice(0, 10);
}
function isISODate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}
function longOf(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "long", day: "numeric" });
}
function loadInitial(): DateRange {
  const empty: DateRange = { checkIn: null, checkOut: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as DateRange;
    if (parsed.checkIn && !isISODate(parsed.checkIn)) return empty;
    if (parsed.checkOut && !isISODate(parsed.checkOut)) return empty;
    const today = todayLocalISO();
    if (parsed.checkIn && parsed.checkIn < today) return empty;
    if (parsed.checkIn && parsed.checkOut && parsed.checkOut <= parsed.checkIn) return { checkIn: parsed.checkIn, checkOut: null };
    return { checkIn: parsed.checkIn ?? null, checkOut: parsed.checkOut ?? null };
  } catch {
    return empty;
  }
}
function localAvailableCount(range: DateRange): number {
  if (!range.checkIn || !range.checkOut) return 0;
  const nights = Math.round((Date.parse(range.checkOut) - Date.parse(range.checkIn)) / 86400000);
  return seedProperties.filter((p) => {
    if (!p.isPublished || p.isArchived) return false;
    if (nights < (p.minNights || 1)) return false;
    if ((p.blockedDates || []).some((d) => d >= range.checkIn! && d < range.checkOut!)) return false;
    return !seedBookings.some(
      (b) =>
        b.propertyId === p.id &&
        (BLOCKING.has(b.status) || (b.purpose === "blocked" && b.status !== "cancelled" && b.status !== "rejected")) &&
        b.checkIn < range.checkOut! &&
        b.checkOut > range.checkIn!,
    );
  }).length;
}

/**
 * "Plan your stay" — scroll-driven Flip Desk Calendar pinned in a tall
 * stage. Marking dates shows the live available-home count (real API) and
 * links to /properties filtered on the server. Dates persist in the
 * browser. Reduced motion: simple static calendar + card.
 */
export default function PlanStaySection({ photos }: { photos?: string[] }) {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end end"] });
  const [range, setRange] = useState<DateRange>(() => ({ checkIn: null, checkOut: null }));
  const [hydrated, setHydrated] = useState(false);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    setRange(loadInitial());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(range));
    } catch { /* storage unavailable — dates just won't persist */ }
  }, [range, hydrated]);

  const complete = Boolean(range.checkIn && range.checkOut);
  const nights = range.checkIn && range.checkOut ? Math.round((Date.parse(range.checkOut) - Date.parse(range.checkIn)) / 86400000) : 0;

  useEffect(() => {
    if (!complete) { setCount(null); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch<{ data: { count: number } }>(
          `/api/availability/count?checkIn=${range.checkIn}&checkOut=${range.checkOut}`,
          {},
          8000,
        );
        if (!cancelled && typeof res?.data?.count === "number") setCount(res.data.count);
        else if (!cancelled) setCount(localAvailableCount(range));
      } catch {
        if (!cancelled) setCount(localAvailableCount(range));
      }
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.checkIn, range.checkOut, complete]);

  const clearDates = () => {
    setRange({ checkIn: null, checkOut: null });
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  };

  const heading = (
    <div className="text-center">
      <p className="inline-flex items-center gap-2 rounded-full bg-mist px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-wood">
        <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Plan your stay
      </p>
      <h2 className="mt-2 text-[24px] font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:mt-3 sm:text-5xl">Flip the calendar, mark your dates</h2>
      <p className="mx-auto mt-2 hidden max-w-xl text-[15px] text-neutral-500 sm:block">
        Scroll to turn the pages — or use the arrows. Tap a check-in and check-out day to see how many verified homes are free.
      </p>
    </div>
  );

  const card = (
    <aside aria-label="Your chosen dates" className="rounded-[28px] bg-white p-4 shadow-lift ring-1 ring-black/5 sm:p-6">
      <h3 className="text-lg font-bold text-ink">Your dates</h3>
      <dl className="mt-3 space-y-2 text-sm sm:mt-4 sm:space-y-3">
        <div className="flex items-center justify-between gap-3">
          <dt className="font-semibold text-neutral-500">Check-in</dt>
          <dd className={cn("font-bold", range.checkIn ? "text-ink" : "text-neutral-400")}>{longOf(range.checkIn)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="font-semibold text-neutral-500">Check-out</dt>
          <dd className={cn("font-bold", range.checkOut ? "text-ink" : "text-neutral-400")}>{longOf(range.checkOut)}</dd>
        </div>
        <div className="hidden items-center justify-between gap-3 border-t border-black/5 pt-3 sm:flex">
          <dt className="font-semibold text-neutral-500">Stay length</dt>
          <dd className="font-bold text-ink" aria-live="polite">{complete ? `${nights} night${nights === 1 ? "" : "s"}` : "—"}</dd>
        </div>
      </dl>

      <p className="mt-3 rounded-2xl bg-mist px-3.5 py-2.5 text-sm font-semibold text-ink sm:mt-4 sm:px-4 sm:py-3" aria-live="polite">
        {!complete
          ? "Pick both dates to see how many homes are free."
          : count === null
            ? "Checking availability…"
            : count > 0
              ? `${count} verified home${count === 1 ? "" : "s"} available for these dates`
              : "No homes free for this range yet — try other dates."}
      </p>

      {complete ? (
        <Button asChild size="lg" className="mt-3 w-full sm:mt-4">
          <Link href={`/properties?checkIn=${range.checkIn}&checkOut=${range.checkOut}`} aria-label={`Find homes available from ${longOf(range.checkIn)} to ${longOf(range.checkOut)}`}>
            Find homes for these dates <ArrowRight aria-hidden />
          </Link>
        </Button>
      ) : (
        <Button size="lg" className="mt-3 w-full sm:mt-4" disabled>
          Find homes for these dates
        </Button>
      )}

      {(range.checkIn || range.checkOut) && (
        <button
          type="button"
          onClick={clearDates}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 sm:mt-3 text-sm font-bold text-wood transition hover:bg-mist focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
        >
          <Eraser className="h-4 w-4" aria-hidden /> Clear dates
        </button>
      )}
      <p className="mt-3 hidden text-xs leading-relaxed text-neutral-400 sm:block">
        Nothing to pay now — you only pay after your stay is completed.
      </p>
    </aside>
  );

  if (reduced) {
    return (
      <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Plan your stay">
        <div className="mx-auto max-w-6xl">
          {heading}
          <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <CalendarFlip photos={photos} value={range} onChange={setRange} />
            {card}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={wrapRef} className="relative h-[330vh] lg:h-[440vh]" aria-label="Plan your stay">
      <div data-lenis-prevent="true" className="sticky top-0 flex h-[100svh] flex-col justify-start overflow-y-auto px-4 pb-4 pt-16 sm:px-10 lg:justify-center lg:overflow-hidden lg:py-6">
        <div className="mx-auto my-auto w-full max-w-6xl">
          {heading}
          <Reveal className="mt-3 sm:mt-8">
            <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
              <CalendarFlip photos={photos} value={range} onChange={setRange} scrollProgress={scrollYProgress} />
              <div className="lg:pt-10">{card}</div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
