"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "./ui/button";

/** sessionStorage key: intro plays once per browser session (home page only). */
const KEY = "nenyahome-loader-done";
const EXIT_MS = 1400;

type Phase = "boot" | "show" | "exit" | "done";

/**
 * Full-screen drone-flight intro video (owner's own clips, joined with soft
 * crossfades — see public/intro/ + repo intro-video/ originals).
 * Plays once per browser session on the home page only; dashboards never
 * mount this wrapper. The poster paints instantly, so there is never a
 * black flash; the video fades in over the poster once actually playing.
 * On end/skip the last frame slowly scales + fades into the real hero while
 * the page floats up and the navbar rises in ("nh:intro-done" — see Navbar).
 * Any failure — slow load, decode error, reduced motion — goes straight home.
 */
export default function IntroLoader({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("boot");
  const [small, setSmall] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const playingRef = useRef(false);
  const exitedRef = useRef(false);

  // Decide once: seen this session or reduced motion -> straight home.
  useEffect(() => {
    if (reduced === null) return; // motion preference not measured yet
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* ignore */ }
    if (seen || reduced) { setPhase("done"); return; }
    document.documentElement.classList.add("nh-intro-active");
    setSmall(window.matchMedia("(max-width: 767px)").matches);
    setPhase("show");
    return () => { document.documentElement.classList.remove("nh-intro-active"); };
  }, [reduced]);

  const finish = () => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    videoRef.current?.pause();
    document.documentElement.classList.remove("nh-intro-active");
    window.dispatchEvent(new Event("nh:intro-done"));
    setPhase("exit");
    window.setTimeout(() => setPhase("done"), EXIT_MS + 200);
  };

  // Autoplay + never-block failsafe: no playback within 6s -> go home.
  useEffect(() => {
    if (phase !== "show") return;
    const v = videoRef.current;
    if (v) {
      const p = v.play();
      if (p) p.catch(() => { /* failsafe timer / error handler will finish */ });
    }
    const t = window.setTimeout(() => { if (!playingRef.current) finish(); }, 6000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, small]);

  const onPlaying = () => { playingRef.current = true; setPlaying(true); };
  const onTime = () => {
    const v = videoRef.current;
    const bar = barRef.current;
    if (v && bar && v.duration > 0) {
      bar.style.width = `${Math.min(100, (v.currentTime / v.duration) * 100)}%`;
    }
  };

  const heroVisible = phase === "exit" || phase === "done";
  const heroDur = phase === "exit" ? EXIT_MS / 1000 : reduced ? 0.15 : 0.7;
  const base = small ? "/intro/intro-720" : "/intro/intro-1080";

  return (
    <>
      {phase !== "done" && (
        <motion.div
          className="fixed inset-0 z-[120] overflow-hidden bg-black"
          initial={false}
          animate={{
            opacity: phase === "show" ? 1 : 0,
            scale: phase === "exit" ? 1.07 : 1,
          }}
          transition={{ duration: phase === "exit" ? EXIT_MS / 1000 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          style={{ pointerEvents: phase === "boot" ? "none" : "auto" }}
          role="status"
          aria-label="Intro video"
        >
          {/* poster paints instantly — no black flash while the video loads */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/intro/poster.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          {phase !== "boot" && (
            <video
              key={base}
              ref={videoRef}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"}`}
              muted
              playsInline
              preload="auto"
              poster="/intro/poster.jpg"
              onPlaying={onPlaying}
              onTimeUpdate={onTime}
              onEnded={finish}
              onError={finish}
              aria-hidden="true"
            >
              <source src={`${base}.webm`} type="video/webm" />
              <source src={`${base}.mp4`} type="video/mp4" />
            </video>
          )}
          <p className="sr-only">Drone flyover arriving at your new home.</p>

          {/* thin progress line */}
          <div
            className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25"
            role="progressbar"
            aria-label="Intro video progress"
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div ref={barRef} className="h-full w-0 bg-wood" />
          </div>

          {phase === "show" && (
            <Button
              variant="outline"
              size="sm"
              onClick={finish}
              className="absolute bottom-6 right-6 border-white/50 bg-black/35 text-white backdrop-blur hover:bg-black/60 hover:text-white"
            >
              Skip intro
            </Button>
          )}
        </motion.div>
      )}

      <motion.main
        initial={false}
        animate={heroVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
        transition={{ duration: heroDur, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.main>
    </>
  );
}
