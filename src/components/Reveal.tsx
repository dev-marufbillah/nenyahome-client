"use client";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/**
 * The one shared scroll-reveal system (spec: cards rise from below with a
 * small zoom-in scale 0.88→1, translateY 48→0, stagger via `delay`).
 * Motion-only (transform/opacity). Content is never hidden if animation
 * fails: whileInView triggers from the visible state, and reduced-motion
 * renders plain content.
 */
export function Reveal({
  children, className, delay = 0, from = "up", once = true,
}: {
  children: ReactNode; className?: string; delay?: number; from?: "up" | "left" | "right"; once?: boolean;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  const initial =
    from === "left" ? { opacity: 0, x: -56, scale: 0.94 } :
    from === "right" ? { opacity: 0, x: 56, scale: 0.94 } :
    { opacity: 0, y: 48, scale: 0.88 };
  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 90, damping: 18, mass: 0.9, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word heading reveal, once. */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  if (reduced) return <span className={className}>{text}</span>;
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block will-change-transform"
          initial={{ opacity: 0, y: 26, rotate: 2 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ delay: i * 0.07, type: "spring", stiffness: 110, damping: 16 }}
        >
          {w}
          {i < words.length - 1 ? "\u00A0" : ""}
        </motion.span>
      ))}
    </span>
  );
}
