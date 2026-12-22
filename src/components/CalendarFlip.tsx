"use client";
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DateRange {
  checkIn: string | null;
  checkOut: string | null;
}

export interface CalendarFlipProps {
  /** Photo strip per month page (falls back to a placeholder block). */
  photos?: string[];
  value: DateRange;
  onChange: (range: DateRange) => void;
  /** "range" = check-in/out picking; "blocked" = toggle individual blocked dates. */
  mode?: "range" | "blocked";
  /** Range mode: unavailable dates. Blocked mode: the current blocked set. */
  blockedDates?: string[];
  disabledDates?: string[];
  onBlockedChange?: (dates: string[]) => void;
  minNights?: number;
  /** How many months ahead the visitor can flip (default 6 → 7 pages incl. current). */
  monthsAhead?: number;
  /** Scroll-driven month flipping (home page sticky stage). */
  scrollProgress?: MotionValue<number>;
  compact?: boolean;
}

const DAY = 86400000;
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EASE = [0.22, 1, 0.36, 1] as const;

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}
function addDaysISO(iso: string, n: number): string {
  return toISO(new Date(parseISO(iso).getTime() + n * DAY));
}
function nightsBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / DAY);
}
function longDate(iso: string): string {
  return parseISO(iso).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
}
function localTodayISO(): string {
  const n = new Date();
  return toISO(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
}

/**
 * Flip Desk Calendar — ONE shared component reused by the home page
 * ("Plan your stay"), the property booking form and the manager dashboard.
 * Pages flip over the top spiral (rotateX + perspective); months can also be
 * changed with buttons, a month picker, swipe, arrow keys or — on the home
 * page — by scrolling. Dates are marked with an animated hand-drawn circle.
 */
export default function CalendarFlip({
  photos = [],
  value,
  onChange,
  mode = "range",
  blockedDates = [],
  disabledDates = [],
  onBlockedChange,
  minNights = 1,
  monthsAhead = 6,
  scrollProgress,
  compact = false,
}: CalendarFlipProps) {
  const reduced = useReducedMotion();
  const todayISO = useMemo(localTodayISO, []);
  const baseMonth = useMemo(() => {
    const d = parseISO(todayISO);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  }, [todayISO]);
  const totalPages = monthsAhead + 1;
  const [[idx, dir], setIdx] = useState<[number, number]>([0, 0]);
  const idxRef = useRef(0);
  const [focusISO, setFocusISO] = useState(todayISO);
  const gridRef = useRef<HTMLDivElement>(null);

  const dummy = useMotionValue(0);
  useMotionValueEvent(scrollProgress ?? dummy, "change", (v) => {
    if (!scrollProgress) return;
    const next = Math.max(0, Math.min(monthsAhead, Math.floor(v * totalPages)));
    if (next !== idxRef.current) {
      idxRef.current = next;
      setIdx(([cur]) => [next, next > cur ? 1 : -1]);
    }
  });

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(monthsAhead, next));
    if (clamped === idxRef.current) return;
    idxRef.current = clamped;
    setIdx(([cur]) => [clamped, clamped > cur ? 1 : -1]);
  };

  const monthDate = new Date(Date.UTC(baseMonth.getUTCFullYear(), baseMonth.getUTCMonth() + idx, 1));
  const year = monthDate.getUTCFullYear();
  const month = monthDate.getUTCMonth();
  const firstDow = monthDate.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const firstISO = `${monthPrefix}-01`;
  const lastISO = `${monthPrefix}-${String(daysInMonth).padStart(2, "0")}`;
  const tabbableISO = focusISO >= firstISO && focusISO <= lastISO ? focusISO : idx === 0 ? todayISO : firstISO;
  const photo = photos.length ? photos[idx % photos.length] : "";

  const disabledSet = useMemo(() => new Set(disabledDates), [disabledDates]);
  const blockedSet = useMemo(() => new Set(blockedDates), [blockedDates]);
  const nights = value.checkIn && value.checkOut ? nightsBetween(value.checkIn, value.checkOut) : 0;

  const mark = (iso: string) => {
    if (iso < todayISO || disabledSet.has(iso)) return;
    if (mode === "blocked") {
      if (blockedSet.has(iso)) onBlockedChange?.(blockedDates.filter((d) => d !== iso));
      else onBlockedChange?.([...blockedDates, iso].sort());
      return;
    }
    if (mode === "range" && blockedSet.has(iso)) return;
    const { checkIn, checkOut } = value;
    if (!checkIn || (checkIn && checkOut)) onChange({ checkIn: iso, checkOut: null });
    else if (iso === checkIn) onChange({ checkIn: null, checkOut: null });
    else if (iso < checkIn) onChange({ checkIn: iso, checkOut: null });
    else {
      let out = iso;
      if (nightsBetween(checkIn, iso) < minNights) out = addDaysISO(checkIn, minNights);
      onChange({ checkIn, checkOut: out });
    }
  };

  const focusDate = (iso: string) => {
    setFocusISO(iso);
    const d = parseISO(iso);
    const off = (d.getUTCFullYear() - baseMonth.getUTCFullYear()) * 12 + (d.getUTCMonth() - baseMonth.getUTCMonth());
    if (off >= 0 && off <= monthsAhead && off !== idxRef.current) goTo(off);
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLElement>(`[data-date="${iso}"]`)?.focus();
    });
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const iso = target.dataset?.date;
    if (!iso) return;
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 7 : e.key === "ArrowUp" ? -7 : 0;
    if (!delta) return;
    e.preventDefault();
    const nextISO = addDaysISO(iso, delta);
    if (nextISO < todayISO) return;
    const d = parseISO(nextISO);
    const off = (d.getUTCFullYear() - baseMonth.getUTCFullYear()) * 12 + (d.getUTCMonth() - baseMonth.getUTCMonth());
    if (off < 0 || off > monthsAhead) return;
    focusDate(nextISO);
  };

  const pageVariants = {
    enter: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, rotateX: d >= 0 ? 58 : -58 }),
    center: { opacity: 1, rotateX: 0 },
    exit: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, rotateX: d >= 0 ? -58 : 58 }),
  };

  const cellFor = (day: number) => {
    const iso = `${monthPrefix}-${String(day).padStart(2, "0")}`;
    const past = iso < todayISO;
    const unavailable = !past && (disabledSet.has(iso) || (mode === "range" && blockedSet.has(iso)));
    const isCheckIn = mode === "range" && value.checkIn === iso;
    const isCheckOut = mode === "range" && value.checkOut === iso;
    const endpoint = isCheckIn || isCheckOut;
    const inRange = mode === "range" && Boolean(value.checkIn && value.checkOut && iso > value.checkIn! && iso < value.checkOut!);
    const rangeStart = inRange && value.checkIn && iso === addDaysISO(value.checkIn, 1);
    const rangeEnd = inRange && value.checkOut && iso === addDaysISO(value.checkOut, -1);
    const blockedSelected = mode === "blocked" && blockedSet.has(iso);
    const state = past ? "in the past" : unavailable ? "unavailable" : isCheckIn ? "check-in selected" : isCheckOut ? "check-out selected" : inRange ? "selected" : blockedSelected ? "blocked" : "available";
    return (
      <button
        key={iso}
        type="button"
        data-date={iso}
        tabIndex={iso === tabbableISO ? 0 : -1}
        disabled={past || unavailable}
        onClick={() => mark(iso)}
        onFocus={() => setFocusISO(iso)}
        aria-label={`${longDate(iso)}, ${state}`}
        aria-pressed={endpoint || inRange || blockedSelected || undefined}
        className={cn(
          "relative h-9 rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood sm:h-11",
          past && "cursor-not-allowed text-neutral-300 line-through decoration-neutral-300",
          unavailable && "cursor-not-allowed bg-[repeating-linear-gradient(45deg,rgba(0,0,0,0.10)_0_4px,transparent_4px_9px)] text-neutral-400",
          !past && !unavailable && !blockedSelected && "text-ink hover:bg-wood/10",
        )}
      >
        {inRange && (
          <span
            aria-hidden
            className={cn("absolute inset-y-1 inset-x-0 bg-wood/20", rangeStart && "rounded-l-full", rangeEnd && "rounded-r-full")}
          />
        )}
        {endpoint && (
          <span aria-hidden className="absolute inset-0.5 rounded-full bg-wood/15" />
        )}
        {blockedSelected ? (
          <span aria-hidden className="absolute inset-1 grid place-items-center rounded-full bg-ink font-bold text-white shadow-soft">
            {day}
          </span>
        ) : (
          <span className={cn("relative", endpoint && "font-bold text-ink")}>{day}</span>
        )}
        {endpoint && (
          <motion.svg
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            fill="none"
            preserveAspectRatio="none"
          >
            <motion.circle
              cx="50"
              cy="50"
              r="44"
              stroke="#C0392B"
              strokeWidth="5"
              strokeLinecap="round"
              transform="rotate(-8 50 50)"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 130, damping: 19 }}
            />
          </motion.svg>
        )}
      </button>
    );
  };

  return (
    <div data-testid="calendar-flip" className="relative mx-auto w-full max-w-[560px]">
      {/* spiral rings */}
      <div aria-hidden className="pointer-events-none absolute -top-2 left-0 right-0 z-30 flex justify-center gap-5 sm:gap-8">
        {Array.from({ length: compact ? 6 : 8 }).map((_, i) => (
          <span key={i} className={cn("rounded-full border-[2.5px] border-neutral-400 shadow-sm", compact ? "h-4 w-2" : "h-5 w-2.5 sm:h-6 sm:w-3")} />
        ))}
      </div>

      <div className="relative" style={{ perspective: 1400 }}>
        <div
          className="relative overflow-hidden rounded-[28px] shadow-lift ring-1 ring-black/10"
          style={{
            backgroundColor: "#fffaf0",
            backgroundImage: "radial-gradient(rgba(138,79,36,0.05) 1px, transparent 1px), linear-gradient(to bottom, #fffdf7, #fdf3df)",
            backgroundSize: "14px 14px, 100% 100%",
          }}
        >
          <AnimatePresence custom={dir} initial={false} mode="popLayout">
            <motion.div
              key={idx}
              custom={dir}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduced ? { duration: 0.25 } : { duration: 0.55, ease: EASE }}
              style={{ transformOrigin: "50% 0%", transformPerspective: 1400 }}
              drag={reduced ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.55}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60 || info.velocity.x < -400) goTo(idxRef.current + 1);
                else if (info.offset.x > 60 || info.velocity.x > 400) goTo(idxRef.current - 1);
              }}
              className="relative touch-pan-y bg-transparent"
              aria-label={`${MONTH_NAMES[month]} ${year}`}
            >
              {/* photo strip */}
              <div className={cn("relative w-full overflow-hidden bg-mist", compact ? "h-16" : "h-12 sm:h-32")}>
                {photo ? (
                  <Image src={photo} alt="" fill sizes="(max-width: 640px) 100vw, 560px" className="object-cover" loading="lazy" />
                ) : (
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-skyframe/60 via-mist to-wood/20" />
                )}
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#fffaf0] to-transparent" />
              </div>

              <div className={cn("px-4 pb-3 pt-2 sm:px-6 sm:pb-5", compact && "px-3 pb-3")}>
                <div className="flex items-end justify-between gap-3">
                  <h3 className={cn("font-bold leading-none tracking-tight text-ink", compact ? "text-2xl" : "text-2xl sm:text-4xl")}>
                    {MONTH_NAMES[month]}
                    <span className="ml-2 align-middle text-sm font-bold uppercase tracking-[0.2em] text-wood">{year}</span>
                  </h3>
                  {mode === "blocked" ? (
                    <p className="shrink-0 rounded-full bg-ink px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white" aria-live="polite">
                      {blockedDates.length} blocked
                    </p>
                  ) : nights > 0 ? (
                    <p className="shrink-0 rounded-full bg-wood px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white" aria-live="polite">
                      {nights} night{nights === 1 ? "" : "s"}
                    </p>
                  ) : value.checkIn ? (
                    <p className="shrink-0 rounded-full bg-skyframe px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-ink" aria-live="polite">
                      Pick check-out
                    </p>
                  ) : null}
                </div>

                <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-widest text-neutral-400 sm:mt-4" aria-hidden>
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>

                <div ref={gridRef} onKeyDown={onGridKey} className="mt-1 grid grid-cols-7 gap-y-0.5" role="group" aria-label={`${MONTH_NAMES[month]} ${year} dates`}>
                  {Array.from({ length: firstDow }).map((_, i) => (
                    <span key={`blank-${i}`} aria-hidden />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => cellFor(i + 1))}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/8 pt-3 sm:mt-4">
                  <button
                    type="button"
                    onClick={() => goTo(idxRef.current - 1)}
                    disabled={idx === 0}
                    aria-label="Previous month"
                    className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-soft ring-1 ring-black/10 transition enabled:hover:bg-wood enabled:hover:text-white disabled:opacity-35 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden />
                  </button>
                  <div className="flex items-center gap-2">
                    <label htmlFor={`cal-month-${monthPrefix}`} className="sr-only">Choose month</label>
                    <select
                      id={`cal-month-${monthPrefix}`}
                      value={idx}
                      onChange={(e) => goTo(Number(e.target.value))}
                      className="field min-w-0 w-auto cursor-pointer rounded-full py-2 text-[13px] font-bold" style={{ width: "auto" }}
                      aria-label="Choose month"
                    >
                      {Array.from({ length: totalPages }).map((_, off) => {
                        const d = new Date(Date.UTC(baseMonth.getUTCFullYear(), baseMonth.getUTCMonth() + off, 1));
                        return (
                          <option key={off} value={off}>
                            {MONTH_NAMES[d.getUTCMonth()]} {d.getUTCFullYear()}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() => { goTo(0); focusDate(todayISO); }}
                      className="rounded-full bg-mist px-3.5 py-2 text-[13px] font-bold text-ink transition hover:bg-skyframe focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                    >
                      Today
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => goTo(idxRef.current + 1)}
                    disabled={idx === monthsAhead}
                    aria-label="Next month"
                    className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-soft ring-1 ring-black/10 transition enabled:hover:bg-wood enabled:hover:text-white disabled:opacity-35 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-wood"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* soft tabletop shadow */}
      <div aria-hidden className="pointer-events-none mx-auto mt-3 h-4 w-4/5 rounded-[100%] bg-black/15 blur-md" />
    </div>
  );
}
