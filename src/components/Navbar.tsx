"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import XIcon from "@/components/XIcon";
import { Search, User, Phone, Menu, X, ChevronDown, LayoutDashboard, LogOut, Facebook, Instagram } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth, dashboardPath } from "@/lib/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Properties", href: "/properties" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [rise, setRise] = useState(true); // false only while the home intro video plays
  const [profileOpen, setProfileOpen] = useState(false);
  const prevY = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { scrollY } = useScroll();

  // Hide while scrolling down, return softly when scrolling stops / up.
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = prevY.current;
    setScrolled(y > 40);
    if (!open) {
      if (y > 180 && y > prev + 4) setHidden(true);
      else if (y < prev - 4) setHidden(false);
    }
    prevY.current = y;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setHidden(false), 750);
  });

  useEffect(() => { setOpen(false); setProfileOpen(false); }, [pathname]);
  useEffect(() => { if (open) setHidden(false); }, [open ]);
  // Intro hand-off: if the drone intro is playing on home, start lowered/faded
  // and rise in softly when it lands. Everywhere else this has no effect.
  useEffect(() => {
    if (!document.documentElement.classList.contains("nh-intro-active")) return;
    setRise(false);
    const done = () => setRise(true);
    window.addEventListener("nh:intro-done", done, { once: true });
    const t = setTimeout(() => setRise(true), 45000); // safety, never stuck hidden
    return () => { window.removeEventListener("nh:intro-done", done); clearTimeout(t); };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setProfileOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <motion.header
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] px-3 pt-3 sm:px-6 sm:pt-5"
      animate={{ y: hidden && !open ? -130 : rise ? 0 : -18, opacity: rise ? 1 : 0 }}
      transition={{ type: "spring", stiffness: 160, damping: 24 }}
      aria-label="Site navigation"
    >
      <div className={cn("relative mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3", scrolled && pathname !== "/" && "rounded-full bg-white/90 px-4 shadow-soft backdrop-blur")}>
        {/* In-canvas top row */}
        <div className="pointer-events-auto relative z-20 shrink-0">
          <Logo />
        </div>

        {/* Dark trapezoid notch with pill navigation (reference hero) */}
        <nav aria-label="Primary" className="pointer-events-auto absolute left-1/2 top-[-10px] z-10 hidden -translate-x-1/2 lg:block lg:top-[-12px]">
          <div className="flex items-center gap-1.5 bg-ink px-7 pb-3 pt-4 shadow-soft [clip-path:polygon(0_0,100%_0,88%_100%,12%_100%)] lg:px-9">
            {LINKS.map((l) => (
              <Link
                key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[13px] font-semibold transition",
                  isActive(l.href) ? "bg-white text-ink" : "text-white ring-1 ring-white/35 hover:bg-white/15"
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>

        {/* Right cluster */}
        <div className="pointer-events-auto relative z-20 flex shrink-0 items-center gap-2 sm:gap-3">
          <Link href="/properties" aria-label="Search properties" className="hidden h-10 w-10 place-items-center rounded-full bg-ink text-white shadow-soft transition hover:scale-105 hover:bg-wood sm:grid">
            <Search className="h-[18px] w-[18px]" />
          </Link>

          {user ? (
            <div className="relative">
              <button
                type="button" onClick={() => setProfileOpen((v) => !v)} aria-haspopup="menu" aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-full bg-ink py-1.5 pl-1.5 pr-3 text-white shadow-soft transition hover:bg-wood"
                aria-label={`Account menu for ${user.name}`}
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-skyframe text-[13px] font-bold text-ink" aria-hidden>
                  {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <span className="hidden max-w-[110px] truncate text-[13px] font-semibold sm:block">{user.name.split(" ")[0]}</span>
                <ChevronDown className={cn("h-4 w-4 transition-transform", profileOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.22 }}
                    className="absolute right-0 top-[calc(100%+10px)] z-[90] w-60 overflow-hidden rounded-[20px] bg-white p-2 shadow-lift ring-1 ring-black/10"
                    role="menu"
                  >
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs capitalize text-neutral-500">{user.role} · {user.email}</p>
                    </div>
                    <Link href={dashboardPath(user.role)} className="flex items-center gap-2 rounded-full px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist" role="menuitem">
                      <LayoutDashboard className="h-4 w-4 text-wood" /> Dashboard
                    </Link>
                    <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-full px-3 py-2.5 text-left text-sm font-semibold text-ink transition hover:bg-mist" role="menuitem">
                      <LogOut className="h-4 w-4 text-wood" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link href="/login" aria-label="Login" className="hidden h-10 w-10 place-items-center rounded-full bg-ink text-white shadow-soft transition hover:scale-105 hover:bg-wood min-[420px]:grid">
                <User className="h-[18px] w-[18px]" />
              </Link>
              <Link href="/login" className="hidden rounded-full border-2 border-ink px-4 py-2 text-[13px] font-bold text-ink transition hover:bg-ink hover:text-white xl:block">Login</Link>
              <Link href="/register" className="whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-[13px] font-bold text-white shadow-soft transition hover:bg-wood sm:px-5">Register</Link>
            </>
          )}

          <span className="hidden items-center gap-2 xl:flex">
            <span className="text-[13px] font-semibold text-ink">Contact</span>
            <a href="tel:+8801700000000" aria-label="Call NenyaHome" className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white shadow-soft transition hover:scale-105 hover:bg-wood">
              <Phone className="h-[17px] w-[17px]" />
            </a>
          </span>

          <button
            type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-soft ring-1 ring-black/10 transition hover:scale-105"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / full drawer */}
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Menu"
            initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto relative z-[85] mx-auto mt-2 max-w-[1600px] rounded-[28px] bg-ink p-5 text-white shadow-lift md:hidden"
          >
            <div className="flex flex-col gap-1">
              {LINKS.map((l, i) => (
                <motion.span key={l.href} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                  <Link href={l.href} className={cn("block rounded-full px-4 py-3 text-lg font-bold tracking-tight transition hover:bg-white/10", isActive(l.href) && "bg-white text-ink")}>
                    {l.label}
                  </Link>
                </motion.span>
              ))}
            </div>
            {!user && (
              <div className="mt-4 flex gap-2 border-t border-white/15 pt-4">
                <Link href="/login" className="flex-1 rounded-full border border-white/40 px-4 py-3 text-center text-sm font-bold">Login</Link>
                <Link href="/register" className="flex-1 rounded-full bg-white px-4 py-3 text-center text-sm font-bold text-ink">Register</Link>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 px-2 text-white/70">
              <a href="#" aria-label="NenyaHome on Facebook" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-white/30 hover:bg-white hover:text-ink"><Facebook className="h-4 w-4" /></a>
              <a href="#" aria-label="NenyaHome on Instagram" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-white/30 hover:bg-white hover:text-ink"><Instagram className="h-4 w-4" /></a>
              <a href="#" aria-label="NenyaHome on X" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-white/30 hover:bg-white hover:text-ink"><XIcon className="h-3.5 w-3.5" /></a>
              <span className="ml-2 text-xs">Verified homes · Fixed pricing · Pay after stay</span>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
