"use client";
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, TrendingUp, X } from "lucide-react";
import { formatBDT } from "@/lib/utils";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

/* Fetch a list from the API, falling back to seed data (demo/offline). */
export function useApiList<T>(path: string, fallback: T[]): [T[], Dispatch<SetStateAction<T[]>>] {
  const [list, setList] = useState<T[]>(fallback);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await apiFetch<T[]>(path, {}, 6000);
        if (alive && Array.isArray(data) && data.length) setList(data);
      } catch { /* keep seed fallback */ }
    })();
    return () => { alive = false; };
  }, [path]);
  return [list, setList];
}

export function CountUp({ value, prefix = "", suffix = "", decimals = 0 }: { value: number; prefix?: string; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setDisplay(v) });
    return () => controls.stop();
  }, [inView, value]);
  const formatted = display.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <span ref={ref} className="tabular-nums">{prefix}{formatted}{suffix}</span>;
}

export function KpiCard({ icon: Icon, label, value, prefix, suffix, sub, delay = 0 }: { icon: React.ElementType; label: string; value: number; prefix?: string; suffix?: string; sub?: string; delay?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 48, scale: 0.88 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 95, damping: 17, delay }}
      className="rounded-[26px] bg-white p-5 shadow-soft ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-skyframe/50 text-wood"><Icon className="h-6 w-6" /></span>
        <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold text-emerald-600"><TrendingUp className="h-3.5 w-3.5" /> live</span>
      </div>
      <p className="mt-4 text-[28px] font-bold leading-none tracking-[-0.03em] text-ink">
        <CountUp value={value} prefix={prefix} suffix={suffix} />
      </p>
      <p className="mt-1.5 text-[13px] font-semibold text-neutral-500">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-neutral-400">{sub}</p>}
    </motion.article>
  );
}

export function Panel({ title, sub, action, children, className }: { title: string; sub?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 48, scale: 0.94 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 90, damping: 18 }}
      className={cn("rounded-[28px] bg-white p-5 shadow-soft ring-1 ring-black/5 sm:p-6", className)}
    >
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
          {sub && <p className="mt-0.5 text-[13px] text-neutral-500">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </motion.section>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthLabel = (key: string) => {
  const m = MONTHS[Number(key.slice(5, 7)) - 1];
  return m ? `${m} ${key.slice(2, 4)}` : key;
};

export function RevenueChart({ data }: { data: { month: string; amount: number }[] }) {
  if (!data.length) return <EmptyState title="No revenue yet" text="Paid transactions will draw the chart automatically." />;
  const chartData = data.map((d) => ({ ...d, label: monthLabel(d.month) }));
  return (
    <div className="h-64 w-full" role="img" aria-label={`Revenue chart: ${chartData.map((d) => `${d.label} ${formatBDT(d.amount)}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6B7280" }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => `৳${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12, fill: "#6B7280" }} axisLine={false} tickLine={false} width={52} />
          <Tooltip formatter={(v) => [formatBDT(Number(v)), "Revenue"]} contentStyle={{ borderRadius: 16, border: "1px solid #E5E7EB", fontWeight: 600 }} />
          <Area type="monotone" dataKey="amount" stroke="#111111" strokeWidth={2.5} fill="#A9CBE5" fillOpacity={0.55} dot={{ r: 3.5, fill: "#8A4F24" }} activeDot={{ r: 5 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const DONUT_COLORS = ["#111111", "#8A4F24", "#A9CBE5", "#5B7A99", "#F59E0B", "#10B981", "#EF4444", "#8B5CF6"];
export function StatusDonut({ data }: { data: { name: string; value: number }[] }) {
  const clean = data.filter((d) => d.value > 0);
  if (!clean.length) return <EmptyState title="No statuses yet" text="Booking statuses will appear here as activity grows." />;
  const total = clean.reduce((a, d) => a + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="h-52 w-52 shrink-0" role="img" aria-label={`Status distribution: ${clean.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={clean} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} strokeWidth={0}>
              {clean.map((d, i) => <Cell key={d.name} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v, name) => [`${v} (${Math.round((Number(v) / total) * 100)}%)`, name]} contentStyle={{ borderRadius: 16, border: "1px solid #E5E7EB", fontWeight: 600 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full max-w-[280px] space-y-2">
        {clean.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2.5 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} aria-hidden />
            <span className="flex-1 font-semibold capitalize text-ink">{d.name.replace(/_/g, " ")}</span>
            <span className="font-bold tabular-nums text-ink">{d.value}</span>
            <span className="text-xs tabular-nums text-neutral-400">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-skyframe/50 text-ink",
  preparation: "bg-violet-100 text-violet-800",
  in_progress: "bg-emerald-100 text-emerald-800",
  completed: "bg-ink text-white",
  rejected: "bg-red-100 text-red-700",
  cancelled: "bg-neutral-200 text-neutral-600",
  unpaid: "bg-amber-100 text-amber-800",
  awaiting: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-neutral-200 text-neutral-600",
  open: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-800",
  active: "bg-emerald-100 text-emerald-800",
  inactive: "bg-neutral-200 text-neutral-600",
  approved: "bg-emerald-100 text-emerald-800",
};
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold capitalize", STATUS_STYLES[status] || "bg-mist text-ink")}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon?: React.ElementType; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-[22px] bg-mist px-6 py-10 text-center">
      {Icon && <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-wood shadow-soft"><Icon className="h-6 w-6" /></span>}
      <p className="mt-3 font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-[18px] bg-mist" />)}
    </div>
  );
}

export interface Column<T> { key: string; label: string; render?: (row: T) => ReactNode; className?: string }
export function DataTable<T extends object>({ columns, rows, emptyTitle, emptyText }: { columns: Column<T>[]; rows: T[]; emptyTitle: string; emptyText: string }) {
  if (!rows.length) return <EmptyState title={emptyTitle} text={emptyText} />;
  return (
    <div className="overflow-x-auto rounded-[20px] ring-1 ring-black/5">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className="bg-mist text-[11px] uppercase tracking-wider text-neutral-500">
            {columns.map((c) => <th key={c.key} scope="col" className={cn("px-4 py-3 font-bold", c.className)}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-neutral-100 align-middle transition hover:bg-mist/60">
              {columns.map((c) => <td key={c.key} className={cn("px-4 py-3.5", c.className)}>{c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? "—")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmButton({
  children, title, message, confirmLabel = "Yes, continue", danger = false, onConfirm, className,
}: {
  children: ReactNode; title: string; message: string; confirmLabel?: string; danger?: boolean;
  onConfirm: () => void | Promise<void>; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); setOpen(false); }
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[130] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={title}>
            <motion.div initial={{ opacity: 0, scale: 0.92, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} transition={{ type: "spring", stiffness: 220, damping: 22 }} className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-lift">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600"><AlertTriangle className="h-7 w-7" /></span>
              <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">{message}</p>
              <div className="mt-6 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border-2 border-neutral-200 text-sm font-bold text-ink transition hover:border-ink">Keep it</button>
                <button type="button" onClick={confirm} disabled={busy} className={cn("h-11 rounded-full text-sm font-bold text-white transition disabled:opacity-50", danger ? "bg-red-600 hover:bg-red-700" : "bg-wood hover:bg-ink")}>
                  {busy ? "Working…" : confirmLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function MonthlyRevenueChart({ payments }: { payments: { amountBDT: number; status: string; createdAt: string }[] }) {
  const map = new Map<string, number>();
  for (const p of payments.filter((x) => x.status === "paid")) {
    const k = p.createdAt.slice(0, 7);
    map.set(k, (map.get(k) || 0) + p.amountBDT);
  }
  const data = [...map.entries()].map(([month, amount]) => ({ month, amount })).sort((a, b) => a.month.localeCompare(b.month));
  return <RevenueChart data={data} />;
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <h1 className="text-balance text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">{title}</h1>
      {sub && <p className="mt-1.5 max-w-2xl text-[15px] text-neutral-500">{sub}</p>}
    </motion.div>
  );
}

export { X as CloseIcon };
