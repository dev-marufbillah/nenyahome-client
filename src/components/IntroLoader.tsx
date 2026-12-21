"use client";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LogoMark } from "./Logo";
import { Button } from "./ui/button";

/**
 * First-visit intro loader (sessionStorage — once per browser session,
 * never on dashboards since this wrapper only exists on the home page).
 * Big logo + fast 0–100% counter (~4s), Skip button, soft fade-out while
 * the home page floats up. Reduced-motion: brief static logo + skip.
 */
export default function IntroLoader({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(true);
  const [count, setCount] = useState(0);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("nenyahome-loader-done") === "1"; } catch { /* ignore */ }
    if (seen) { setShow(false); setChecked(true); return; }
    setChecked(true);
    const step = reduced ? 34 : 9;
    const tickMs = reduced ? 30 : 42;
    const id = setInterval(() => {
      setCount((c) => {
        const next = c + Math.max(1, Math.round(step * (0.5 + Math.random())));
        if (next >= 100) {
          clearInterval(id);
          try { sessionStorage.setItem("nenyahome-loader-done", "1"); } catch { /* ignore */ }
          setTimeout(() => setShow(false), 380);
          return 100;
        }
        return next;
      });
    }, tickMs);
    return () => clearInterval(id);
  }, [reduced]);

  const skip = () => {
    try { sessionStorage.setItem("nenyahome-loader-done", "1"); } catch { /* ignore */ }
    setShow(false);
  };

  return (
    <>
      <AnimatePresence>
        {show && checked && (
          <motion.div
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-white px-6"
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: reduced ? 0.15 : 0.7, ease: "easeOut" }}
            role="status" aria-label="Loading NenyaHome"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 90, damping: 16 }}
              className="flex flex-col items-center"
            >
              <LogoMark className="h-16 w-16" />
              <p className="mt-5 text-4xl font-bold tracking-[-0.04em] text-ink sm:text-5xl">
                Nenya<span className="text-wood">Home</span>
              </p>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-neutral-400">Your Dream · Property · Nest</p>
            </motion.div>
            <p className="mt-10 text-6xl font-bold tabular-nums tracking-[-0.04em] text-ink" aria-live="off">{count}<span className="text-wood">%</span></p>
            <div className="mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={100} aria-label="Loading progress">
              <div className="h-full rounded-full bg-ink transition-[width] duration-150 ease-out" style={{ width: `${count}%` }} />
            </div>
            <p className="mt-4 text-sm text-neutral-500">Opening your next home…</p>
            <Button variant="outline" size="sm" onClick={skip} className="absolute bottom-8">Skip intro</Button>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.main
        initial={false}
        animate={show ? { opacity: 0, y: 48 } : { opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0.1 : 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.main>
    </>
  );
}
