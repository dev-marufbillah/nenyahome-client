"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  LayoutDashboard, Home, CalendarCheck2, CreditCard, UserRound, Building2, KeyRound,
  Users, UserCog, Tags, ReceiptText, Image as ImageIcon, Menu, LogOut, Bell, ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/data";
import { cn } from "@/lib/utils";
import AssistantChat from "@/components/AssistantChat";

interface NavItem { label: string; href: string; icon: React.ElementType }
const NAV: Record<Role, NavItem[]> = {
  customer: [
    { label: "Overview", href: "/dashboard/customer", icon: LayoutDashboard },
    { label: "Explore Properties", href: "/dashboard/customer/properties", icon: Home },
    { label: "My Bookings", href: "/dashboard/customer/bookings", icon: CalendarCheck2 },
    { label: "Payments", href: "/dashboard/customer/payments", icon: CreditCard },
    { label: "Wishlist", href: "/dashboard/customer/wishlist", icon: ShieldCheck },
    { label: "Profile", href: "/dashboard/customer/profile", icon: UserRound },
  ],
  manager: [
    { label: "Overview", href: "/dashboard/manager", icon: LayoutDashboard },
    { label: "My Properties", href: "/dashboard/manager/properties", icon: Building2 },
    { label: "Booking Requests", href: "/dashboard/manager/bookings", icon: CalendarCheck2 },
    { label: "Stays", href: "/dashboard/manager/stays", icon: KeyRound },
    { label: "Payments", href: "/dashboard/manager/payments", icon: CreditCard },
    { label: "Profile & Business", href: "/dashboard/manager/profile", icon: UserRound },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Managers", href: "/dashboard/admin/managers", icon: Building2 },
    { label: "Customers", href: "/dashboard/admin/customers", icon: Users },
    { label: "Properties", href: "/dashboard/admin/properties", icon: Home },
    { label: "Categories", href: "/dashboard/admin/categories", icon: Tags },
    { label: "Bookings", href: "/dashboard/admin/bookings", icon: CalendarCheck2 },
    { label: "Transactions", href: "/dashboard/admin/transactions", icon: ReceiptText },
    { label: "Site Content", href: "/dashboard/admin/site-content", icon: ImageIcon },
    { label: "Profile", href: "/dashboard/admin/profile", icon: UserCog },
  ],
};

function humanize(path: string, role: Role) {
  const base = `/dashboard/${role}`;
  const rest = path.replace(base, "").split("/").filter(Boolean);
  if (!rest.length) return role === "admin" ? "Platform overview" : role === "manager" ? "Manager overview" : "My NenyaHome";
  return rest.map((s) => s.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())).join(" · ");
}

export default function DashboardShell({ role, children }: { role: Role; children: ReactNode }) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [notifCount] = useState(3);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    else if (user.role !== role) router.replace("/unauthorized");
  }, [ready, user, role, pathname, router]);

  useEffect(() => { setDrawer(false); }, [pathname]);

  const items = NAV[role];
  const isActive = (href: string) => {
    if (href === `/dashboard/${role}`) return pathname === href;
    return pathname.startsWith(href);
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-2 pb-2 pt-1"><Logo dark /></div>
      <p className="px-3 pb-3 pt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
        {role === "admin" ? "NenyaHome Admin" : role === "manager" ? "Property Manager" : "Customer"}
      </p>
      <nav aria-label={`${role} dashboard`} className="flex-1 space-y-1 overflow-y-auto">
        {items.map((item, i) => (
          <motion.div
            key={item.href}
            initial={{ opacity: 0, x: -22 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 + i * 0.06, type: "spring", stiffness: 140, damping: 20 }}
            className="block"
          >
            <Link
              href={item.href} aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold transition",
                isActive(item.href) ? "bg-white text-ink shadow-soft" : "text-white/75 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className={cn("h-5 w-5 shrink-0", isActive(item.href) ? "text-wood" : "text-skyframe")} />
              {item.label}
            </Link>
          </motion.div>
        ))}
      </nav>
      {user && (
        <div className="mt-4 rounded-[22px] bg-white/10 p-4 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-skyframe text-sm font-bold text-ink" aria-hidden>
              {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-white">{user.name}</span>
              <span className="block truncate text-xs capitalize text-white/60">{user.role} account</span>
            </span>
          </div>
          <button type="button" onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-ink transition hover:bg-wood hover:text-white">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      )}
    </div>
  );

  if (!ready || !user || user.role !== role) {
    return (
      <div className="flex min-h-svh bg-mist" aria-label="Checking your session">
        <div className="hidden w-[280px] shrink-0 bg-ink p-6 lg:block">
          <div className="space-y-3">
            <div className="h-9 w-40 animate-pulse rounded-full bg-white/15" />
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-full bg-white/10" />)}
          </div>
        </div>
        <div className="flex-1 space-y-5 p-6 sm:p-8" aria-busy="true">
          <div className="h-12 w-64 animate-pulse rounded-full bg-white" />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-[26px] bg-white" />)}
          </div>
          <div className="h-72 animate-pulse rounded-[28px] bg-white" />
          <p className="text-sm font-semibold text-neutral-400">Checking your NenyaHome session…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh bg-mist">
      {/* Desktop sidebar — full height */}
      <motion.aside
        initial={{ x: -70, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 90, damping: 20 }}
        className="sticky top-0 hidden h-svh w-[280px] shrink-0 overflow-y-auto bg-ink p-5 text-white lg:block"
        aria-label="Dashboard sidebar"
      >
        {sidebar}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.button type="button" aria-label="Close dashboard menu" onClick={() => setDrawer(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-ink/60 backdrop-blur-sm lg:hidden" />
            <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", stiffness: 160, damping: 24 }} className="fixed inset-y-0 left-0 z-[71] w-[85vw] max-w-[300px] overflow-y-auto bg-ink p-5 text-white lg:hidden" aria-label="Dashboard menu">
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between gap-3 bg-white/90 px-4 py-3 shadow-soft backdrop-blur lg:hidden">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open dashboard menu" className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white"><Menu className="h-5 w-5" /></button>
          <Logo />
          <span className="relative grid h-11 w-11 place-items-center rounded-full bg-mist" aria-label={`${notifCount} notifications`}>
            <Bell className="h-5 w-5 text-ink" />
            <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-wood text-[10px] font-bold text-white">{notifCount}</span>
          </span>
        </header>

        {/* Desktop header */}
        <motion.header
          initial={{ y: -36, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 110, damping: 20 }}
          className="sticky top-0 z-40 hidden items-center justify-between gap-4 bg-mist/85 px-8 py-5 backdrop-blur lg:flex"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-wood">{role} dashboard</p>
            <p className="text-lg font-bold tracking-tight text-ink">{humanize(pathname, role)}</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" aria-label={`Notifications, ${notifCount} unread`} className="relative grid h-11 w-11 place-items-center rounded-full bg-white shadow-soft transition hover:bg-skyframe">
              <Bell className="h-5 w-5 text-ink" />
              <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-wood text-[10px] font-bold text-white">{notifCount}</span>
            </button>
            <Link href={role === "admin" ? "/dashboard/admin" : role === "manager" ? "/dashboard/manager" : "/dashboard/customer"} className="flex items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-soft transition hover:bg-skyframe/40">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[12px] font-bold text-white" aria-hidden>{user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <span className="max-w-[140px] truncate text-sm font-bold text-ink">{user.name}</span>
            </Link>
          </div>
        </motion.header>

        <motion.main
          initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 80, damping: 19, delay: 0.08 }}
          className="px-4 pb-20 pt-5 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </motion.main>
      </div>

      {role === "customer" && <AssistantChat />}
    </div>
  );
}
