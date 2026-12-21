import Link from "next/link";
import { cn } from "@/lib/utils";

/** NenyaHome logo mark: a house roof + keyhole door inside a rounded square. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={cn("h-9 w-9", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#111111" />
      <path d="M9 21.5 20 11l11 10.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 19.5V29h13v-9.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="23.4" r="1.9" fill="#A9CBE5" />
      <path d="M20 24.6v3" stroke="#A9CBE5" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="NenyaHome — home">
      <LogoMark className="transition-transform duration-500 group-hover:-rotate-6" />
      <span className={cn("text-[17px] font-bold tracking-[-0.03em] leading-none sm:text-[19px]", dark ? "text-white" : "text-ink")}>
        Nenya<span className={dark ? "text-skyframe" : "text-wood"}>Home</span>
      </span>
    </Link>
  );
}
