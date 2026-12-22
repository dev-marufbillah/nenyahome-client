"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  Users, UserCog, Building2, Home, CalendarCheck2, CheckCircle2, Wallet, ReceiptText, Tags, Plus,
  ShieldCheck, ShieldAlert, Flag, ArrowUp, ArrowDown, Camera, Save, X, Search, Eye, EyeOff, RotateCcw, Image as ImageIcon,
} from "lucide-react";
import {
  categories as seedCategories, properties as seedProps, seedBookings, seedPayments, siteContent as seedContent,
  users as seedUsers, type BookingRec, type CategoryRec, type PaymentRec, type PartnerApplication, type PropertyRec, type SiteContent, type UserRec, type IssueRec,
} from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/utils";
import { Button } from "../ui/button";
import { ConfirmButton, DataTable, EmptyState, KpiCard, MonthlyRevenueChart, PageTitle, Panel, StatusBadge, StatusDonut, useApiList } from "./ui";
import { ManagerPropertyEditor, fileToDataUrl } from "./views-manager";
import { cn } from "@/lib/utils";

const userName = (id: string) => seedUsers.find((u) => u.id === id)?.name || "NenyaHome user";

async function tryApi(path: string, init?: RequestInit) {
  try { return await apiFetch(path, init || {}); } catch { return null; }
}

/* ---------------- Overview ---------------- */
export function AdminOverview() {
  const [users] = useApiList<UserRec>("/api/admin/users", seedUsers);
  const [props] = useApiList<PropertyRec>("/api/admin/properties", seedProps);
  const [bookings] = useApiList<BookingRec>("/api/admin/bookings", seedBookings);
  const [payments] = useApiList<PaymentRec>("/api/admin/transactions", seedPayments);
  const revenue = payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amountBDT, 0);
  const statusData = ["pending", "confirmed", "preparation", "in_progress", "completed", "rejected", "cancelled"]
    .map((s) => ({ name: s, value: bookings.filter((b) => b.status === s).length }));
  const popular = props.map((p) => ({ name: p.name, count: bookings.filter((b) => b.propertyId === p.id).length }))
    .sort((a, b) => b.count - a.count).slice(0, 5);
  const maxPop = Math.max(1, ...popular.map((p) => p.count));
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");

  return (
    <div className="space-y-6">
      <PageTitle title="Platform overview" sub="Every customer, manager, property and taka — supervised in one calm admin view." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Users} label="Customers" value={users.filter((u) => u.role === "customer").length} delay={0} />
        <KpiCard icon={Building2} label="Property managers" value={users.filter((u) => u.role === "manager").length} delay={0.07} />
        <KpiCard icon={Home} label="Properties" value={props.length} sub={`${props.filter((p) => p.isPublished).length} published`} delay={0.14} />
        <KpiCard icon={CalendarCheck2} label="Bookings" value={bookings.length} delay={0.21} />
        <KpiCard icon={CheckCircle2} label="Completed stays" value={bookings.filter((b) => b.status === "completed").length} delay={0.28} />
        <KpiCard icon={Wallet} label="Platform revenue" value={revenue} prefix="৳" sub="paid transactions only" delay={0.35} />
        <KpiCard icon={ReceiptText} label="Transactions" value={payments.length} delay={0.42} />
        <KpiCard icon={ShieldAlert} label="Awaiting payment" value={awaiting.length} sub={`${formatBDT(awaiting.reduce((a, b) => a + b.total, 0))} completed-but-unpaid`} delay={0.49} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Monthly revenue" sub="Paid transactions (BDT)" className="xl:col-span-8">
          <MonthlyRevenueChart payments={payments} />
        </Panel>
        <Panel title="Booking statuses" sub="Platform-wide distribution" className="xl:col-span-4">
          <StatusDonut data={statusData} />
        </Panel>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Most booked properties" sub="By booking count" className="xl:col-span-5">
          <ul className="space-y-3.5">
            {popular.length === 0 && <EmptyState title="No bookings yet" text="Popular properties will rank here." />}
            {popular.map((p) => (
              <li key={p.name}>
                <span className="flex items-center justify-between text-sm"><span className="truncate font-bold text-ink">{p.name}</span><span className="font-bold tabular-nums text-wood">{p.count}</span></span>
                <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-mist"><motion.span className="block h-full rounded-full bg-wood" initial={{ width: 0 }} whileInView={{ width: `${(p.count / maxPop) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: "easeOut" }} /></span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Completed but unpaid" sub="Guests owe only after checkout" className="xl:col-span-7">
          <DataTable
            columns={[
              { key: "customer", label: "Customer", render: (b: BookingRec) => <strong className="text-ink">{userName(b.customerId)}</strong> },
              { key: "property", label: "Property", render: (b: BookingRec) => b.propertyName },
              { key: "amount", label: "Due", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
              { key: "manager", label: "Manager", render: (b: BookingRec) => userName(b.managerId) },
            ]}
            rows={awaiting}
            emptyTitle="Nothing outstanding" emptyText="Every completed stay has been paid in full."
          />
        </Panel>
      </div>
    </div>
  );
}

/* ---------------- Managers ---------------- */
interface PartnerAppRec extends PartnerApplication {}
const SEED_APPS: PartnerAppRec[] = [
  { id: "pa-seed-1", businessName: "Padma River Stays", ownerName: "Tanvir Hasan", email: "tanvir@example.com", contact: "+8801700000099", address: "Rajshahi Sadar", description: "Six riverside apartments, fully furnished.", status: "pending", createdAt: "2026-03-01T09:00:00.000Z" },
];

export function AdminManagers() {
  const [users, setUsers] = useApiList<UserRec>("/api/admin/users?role=manager", seedUsers.filter((u) => u.role === "manager"));
  const [apps, setApps] = useState<PartnerAppRec[]>(SEED_APPS);
  const [authorizeEmail, setAuthorizeEmail] = useState("");
  const [authorizeBiz, setAuthorizeBiz] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const data = await tryApi("/api/admin/partner-applications");
      if (Array.isArray(data) && data.length) setApps(data as PartnerAppRec[]);
    })();
  }, []);

  const reviewApp = async (app: PartnerAppRec, status: "approved" | "rejected") => {
    await tryApi(`/api/admin/partner-applications/${app.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status } : a));
    toast.success(status === "approved" ? "Application approved" : "Application rejected", { description: app.businessName });
  };
  const toggleStatus = async (u: UserRec) => {
    const next = u.status === "active" ? "inactive" : "active";
    await tryApi(`/api/admin/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
    setUsers((prev) => prev.map((x) => x.id === u.id ? { ...x, status: next } : x));
    toast.success(`${u.name} ${next === "active" ? "activated" : "deactivated"}`);
  };
  const authorize = async (e: FormEvent) => {
    e.preventDefault();
    const email = authorizeEmail.trim().toLowerCase();
    const found = seedUsers.find((u) => u.email.toLowerCase() === email);
    const res = await tryApi("/api/admin/authorize-manager", { method: "POST", body: JSON.stringify({ email, businessName: authorizeBiz }) });
    if (res) { toast.success("Manager authorized"); setAuthorizeEmail(""); setAuthorizeBiz(""); return; }
    if (!found) { toast.error("No account with that email yet", { description: "They must register first — then you can authorize them as a manager." }); return; }
    setUsers((prev) => prev.some((x) => x.id === found.id) ? prev.map((x) => x.id === found.id ? { ...x, role: "manager", status: "active" } : x) : [...prev, { ...found, role: "manager", status: "active" }]);
    toast.success(`${found.name} is now a Property Manager (demo mode)`);
    setAuthorizeEmail(""); setAuthorizeBiz("");
  };

  const managers = users.filter((u) => u.role === "manager");
  const detail = managers.find((m) => m.id === expanded);

  return (
    <div className="space-y-6">
      <PageTitle title="Managers" sub="Verified property businesses. Approve applications, authorize registered users, activate or deactivate." />
      <Panel title="Partner applications" sub="Businesses waiting for your decision">
        <DataTable
          columns={[
            { key: "biz", label: "Business", render: (a: PartnerAppRec) => <span><strong className="block text-ink">{a.businessName}</strong><span className="text-xs text-neutral-400">{a.ownerName} · {a.email}</span></span> },
            { key: "desc", label: "About", render: (a: PartnerAppRec) => <span className="line-clamp-2 max-w-[280px] text-[13px] text-neutral-600">{a.description}</span> },
            { key: "status", label: "Status", render: (a: PartnerAppRec) => <StatusBadge status={a.status === "pending" ? "pending" : a.status === "approved" ? "approved" : "rejected"} /> },
            { key: "actions", label: "Decision", render: (a: PartnerAppRec) => a.status === "pending" ? (
              <span className="flex gap-2">
                <button type="button" onClick={() => reviewApp(a, "approved")} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-emerald-700">Approve</button>
                <button type="button" onClick={() => reviewApp(a, "rejected")} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">Reject</button>
              </span>) : <span className="text-xs font-semibold text-neutral-400">Decided</span> },
          ]}
          rows={apps}
          emptyTitle="No applications" emptyText="Partner applications from /become-partner will queue here."
        />
      </Panel>

      <Panel title="Authorize a registered user as manager" sub="They must have an account first — this never creates credentials from thin air.">
        <form onSubmit={authorize} className="flex flex-wrap gap-3">
          <input value={authorizeEmail} onChange={(e) => setAuthorizeEmail(e.target.value)} type="email" required placeholder="Registered user email" className="field min-w-[220px] flex-1" aria-label="Registered user email to authorize" />
          <input value={authorizeBiz} onChange={(e) => setAuthorizeBiz(e.target.value)} placeholder="Business name (optional)" className="field min-w-[200px] flex-1" aria-label="Business name for the new manager" />
          <Button type="submit" variant="wood"><ShieldCheck className="h-4 w-4" /> Authorize manager</Button>
        </form>
        <p className="mt-2 text-[12px] text-neutral-400">Try with a demo customer email after registering it, or manager2@nenyahome.com to see the flow.</p>
      </Panel>

      <Panel title="All managers" sub={`${managers.length} manager(s)`}>
        <DataTable
          columns={[
            { key: "mgr", label: "Manager", render: (u: UserRec) => <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{u.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span><span><strong className="block text-ink">{u.name}</strong><span className="block text-xs text-neutral-400">{u.email}</span></span></span> },
            { key: "props", label: "Properties", render: (u: UserRec) => seedProps.filter((p) => p.managerId === u.id).length },
            { key: "status", label: "Status", render: (u: UserRec) => <StatusBadge status={u.status} /> },
            { key: "actions", label: "Actions", render: (u: UserRec) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setExpanded(expanded === u.id ? null : u.id)} className="rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe" aria-expanded={expanded === u.id}>Details</button>
                <button type="button" onClick={() => toggleStatus(u)} className={cn("rounded-full px-3.5 py-2 text-[12px] font-bold ring-1 transition", u.status === "active" ? "bg-red-50 text-red-600 ring-red-200 hover:bg-red-600 hover:text-white" : "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-600 hover:text-white")}>
                  {u.status === "active" ? "Deactivate" : "Activate"}
                </button>
              </span>) },
          ]}
          rows={managers}
          emptyTitle="No managers yet" emptyText="Approve an application or authorize a registered user above."
        />
        {detail && (
          <div className="mt-5 rounded-[20px] bg-mist p-5 text-sm">
            <p className="font-bold text-ink">{detail.name} · {detail.email} · {detail.contact || "no contact"}</p>
            <p className="mt-2 text-neutral-600">
              Properties: {seedProps.filter((p) => p.managerId === detail.id).map((p) => p.name).join(", ") || "none yet"}.
              Bookings handled: {seedBookings.filter((b) => b.managerId === detail.id).length}.
            </p>
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ---------------- Customers ---------------- */
export function AdminCustomers() {
  const [users, setUsers] = useApiList<UserRec>("/api/admin/users?role=customer", seedUsers.filter((u) => u.role === "customer"));
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pendingRole, setPendingRole] = useState<{ user: UserRec; role: UserRec["role"] } | null>(null);
  const allUsers = useMemo(() => {
    const map = new Map<string, UserRec>();
    for (const u of [...seedUsers, ...users]) map.set(u.id, u);
    return [...map.values()];
  }, [users]);
  const customers = allUsers.filter((u) => u.role === "customer" && (`${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase())));
  const detail = allUsers.find((u) => u.id === expanded);

  const applyRole = async () => {
    if (!pendingRole) return;
    const { user, role } = pendingRole;
    await tryApi(`/api/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ role }) });
    setUsers((prev) => prev.map((x) => x.id === user.id ? { ...x, role } : x));
    toast.success(`${user.name} is now ${role === "admin" ? "an Admin" : role === "manager" ? "a Manager" : "a Customer"}`);
    setPendingRole(null);
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Customers" sub="Search by name or email. Role changes always ask for confirmation first." />
      <Panel
        title="All customers" sub={`${customers.length} customer(s)`}
        action={(
          <label className="relative">
            <span className="sr-only">Search customers by name or email</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" className="field w-56 py-2.5 pl-10" />
          </label>
        )}
      >
        <DataTable
          columns={[
            { key: "cust", label: "Customer", render: (u: UserRec) => <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-skyframe text-[12px] font-bold text-ink">{u.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span><span><strong className="block text-ink">{u.name}</strong><span className="block text-xs text-neutral-400">{u.email}</span></span></span> },
            { key: "bookings", label: "Bookings", render: (u: UserRec) => seedBookings.filter((b) => b.customerId === u.id).length },
            { key: "since", label: "Joined", render: (u: UserRec) => formatDate(u.createdAt) },
            { key: "role", label: "Change role", render: (u: UserRec) => (
              <select value={u.role} aria-label={`Role for ${u.name}`} onChange={(e) => setPendingRole({ user: u, role: e.target.value as UserRec["role"] })} className="field w-36 py-2 text-[13px]">
                <option value="customer">Customer</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>) },
            { key: "actions", label: "", render: (u: UserRec) => <button type="button" onClick={() => setExpanded(expanded === u.id ? null : u.id)} className="rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe" aria-expanded={expanded === u.id}>Details</button> },
          ]}
          rows={customers}
          emptyTitle="No customers match" emptyText="Try a different name or email search."
        />
        {detail && (
          <div className="mt-5 rounded-[20px] bg-mist p-5 text-sm">
            <p className="font-bold text-ink">{detail.name} · {detail.email} · {detail.contact || "no contact"}</p>
            <p className="mt-1.5 text-neutral-600">
              Bookings: {seedBookings.filter((b) => b.customerId === detail.id).map((b) => `${b.propertyName} (${b.status})`).join(" · ") || "none yet"}.
            </p>
          </div>
        )}
      </Panel>

      <AnimatePresence>
        {pendingRole && (
          <motion.div className="fixed inset-0 z-[130] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Confirm role change">
            <motion.div initial={{ opacity: 0, scale: 0.94, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-lift">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-skyframe/60 text-wood"><UserCog className="h-7 w-7" /></span>
              <h3 className="mt-4 text-lg font-bold text-ink">Change role?</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">Make <strong className="text-ink">{pendingRole.user.name}</strong> a <strong className="capitalize text-wood">{pendingRole.role}</strong>? Their dashboard access changes immediately.</p>
              <div className="mt-6 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPendingRole(null)} className="h-11 rounded-full border-2 border-neutral-200 text-sm font-bold text-ink transition hover:border-ink">Keep role</button>
                <button type="button" onClick={applyRole} className="h-11 rounded-full bg-wood text-sm font-bold text-white transition hover:bg-ink">Yes, change role</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Properties (admin) ---------------- */
export function AdminProperties() {
  const [list, setList] = useApiList<PropertyRec>("/api/admin/properties", seedProps);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [editing, setEditing] = useState<PropertyRec | null>(null);
  const rows = list.filter((p) => {
    if (visibility === "published" && !p.isPublished) return false;
    if (visibility === "hidden" && p.isPublished) return false;
    if (visibility === "archived" && !p.isArchived) return false;
    return `${p.name} ${p.location}`.toLowerCase().includes(search.toLowerCase());
  });

  const toggle = async (p: PropertyRec) => {
    await tryApi(`/api/admin/properties/${p.id}`, { method: "PATCH", body: JSON.stringify({ isPublished: !p.isPublished }) });
    setList((prev) => prev.map((x) => x.id === p.id ? { ...x, isPublished: !x.isPublished } : x));
    toast.success(p.isPublished ? "Hidden from guests" : "Published again");
  };
  const remove = async (p: PropertyRec) => {
    await tryApi(`/api/admin/properties/${p.id}`, { method: "DELETE" });
    setList((prev) => prev.map((x) => x.id === p.id ? { ...x, isArchived: true, isPublished: false } : x).filter((x) => !x.isArchived || visibility === "archived"));
    toast.success("Property archived", { description: "Booking history is preserved — archived, never hard-deleted." });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Properties" sub="Platform-wide oversight: search, edit, show/hide or archive any listing. Managers edit only their own." />
      {editing && (
        <Panel title={`Editing ${editing.name}`} sub="Admin edits use the same property form with inline features.">
          <ManagerPropertyEditor key={editing.id} initial={editing} onSaved={(p) => { setList((prev) => prev.map((x) => x.id === p.id ? p : x)); setEditing(null); }} onCancel={() => setEditing(null)} />
        </Panel>
      )}
      <Panel
        title="All properties" sub={`${rows.length} shown`}
        action={(
          <div className="flex flex-wrap gap-2">
            <label className="relative">
              <span className="sr-only">Search properties</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or area…" className="field w-52 py-2.5 pl-10" />
            </label>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className="field w-auto py-2.5" aria-label="Filter by visibility">
              <option value="all">All visibility</option><option value="published">Published</option><option value="hidden">Hidden</option><option value="archived">Archived</option>
            </select>
          </div>
        )}
      >
        <DataTable
          columns={[
            { key: "property", label: "Property", render: (p: PropertyRec) => (
              <span className="flex items-center gap-3">
                <span className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-[12px]"><Image src={p.images[0]} alt="" fill sizes="72px" className="object-cover" /></span>
                <span><Link href={`/properties/${p.id}`} className="font-bold text-ink hover:text-wood">{p.name}</Link><span className="block text-xs text-neutral-400">{p.location} · {p.businessName}</span></span>
              </span>) },
            { key: "price", label: "Price/night", render: (p: PropertyRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(p.pricePerNight)}</strong> },
            { key: "visibility", label: "Visibility", render: (p: PropertyRec) => <StatusBadge status={p.isArchived ? "cancelled" : p.isPublished ? "paid" : "pending"} /> },
            { key: "actions", label: "Actions", render: (p: PropertyRec) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setEditing(p)} className="rounded-full bg-ink px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-wood">Edit</button>
                {!p.isArchived && <button type="button" onClick={() => toggle(p)} className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe">{p.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{p.isPublished ? "Hide" : "Show"}</button>}
                {!p.isArchived && (
                  <ConfirmButton title="Archive this property?" message={`${p.name} will be archived (booking history kept) and hidden from guests.`} confirmLabel="Archive" danger onConfirm={() => remove(p)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">Archive</ConfirmButton>
                )}
              </span>) },
          ]}
          rows={rows}
          emptyTitle="No properties match" emptyText="Adjust the search or visibility filter."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Categories ---------------- */
export function AdminCategories() {
  const [list, setList] = useApiList<CategoryRec>("/api/categories", seedCategories);
  const [form, setForm] = useState({ name: "", description: "", image: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [blockMsg, setBlockMsg] = useState<string | null>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try { const url = await fileToDataUrl(f); setForm((prev) => ({ ...prev, image: url })); setImgError(null); }
    catch (e) { setImgError((e as Error).message); }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { toast.error("Category name is required."); return; }
    if (editingId) {
      await tryApi(`/api/admin/categories/${editingId}`, { method: "PATCH", body: JSON.stringify(form) });
      setList((prev) => prev.map((c) => c.id === editingId ? { ...c, ...form } : c));
      toast.success("Category updated");
    } else {
      const cat: CategoryRec = { id: `cat-${Date.now().toString(36)}`, ...form, image: form.image || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80" };
      await tryApi("/api/admin/categories", { method: "POST", body: JSON.stringify(form) });
      setList((prev) => [...prev, cat]);
      toast.success("Category created");
    }
    setForm({ name: "", description: "", image: "" }); setEditingId(null);
  };
  const remove = async (c: CategoryRec) => {
    if (seedProps.some((p) => p.categoryId === c.id)) {
      setBlockMsg(`“${c.name}” is in use by live properties and cannot be deleted. Reassign those homes first.`);
      toast.error("Category in use — deletion blocked");
      return;
    }
    await tryApi(`/api/admin/categories/${c.id}`, { method: "DELETE" });
    setList((prev) => prev.filter((x) => x.id !== c.id));
    setBlockMsg(null);
    toast.success("Category deleted");
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Categories" sub="Apartment, Villa, Duplex, Cottage, Family Home — plus any you add. In-use categories can’t be deleted." />
      <Panel title={editingId ? "Edit category" : "Add a category"} sub="Name, description and an image or icon.">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-name" className="field-label">Name</label>
              <input id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" placeholder="e.g. Penthouse" />
            </div>
            <div>
              <label htmlFor="cat-desc" className="field-label">Description</label>
              <input id="cat-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field" placeholder="Short, guest-facing line" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {form.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={form.image} alt="Category preview" className="h-16 w-24 rounded-[14px] object-cover ring-1 ring-black/10" /> : (
              <span className="grid h-16 w-24 place-items-center rounded-[14px] bg-mist text-neutral-400"><ImageIcon className="h-6 w-6" /></span>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-wood">
              <Camera className="h-4 w-4" /> Upload image
              <input type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} aria-label="Upload category image" />
            </label>
            <input value={form.image.startsWith("data:") ? "" : form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="…or paste image URL" className="field min-w-[200px] flex-1" aria-label="Category image URL" />
          </div>
          {imgError && <p className="text-xs font-semibold text-red-600" role="alert">{imgError}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="wood"><Save className="h-4 w-4" /> {editingId ? "Save category" : "Add category"}</Button>
            {editingId && <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm({ name: "", description: "", image: "" }); }}>Cancel edit</Button>}
          </div>
        </form>
        {blockMsg && <p className="mt-4 flex items-center gap-2 rounded-[16px] bg-amber-50 px-4 py-3 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-200" role="alert"><ShieldAlert className="h-4 w-4 shrink-0" />{blockMsg}</p>}
      </Panel>

      <Panel title="All categories" sub={`${list.length} categor${list.length === 1 ? "y" : "ies"}`} action={<span className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1.5 text-[11px] font-bold text-neutral-500"><Tags className="h-3.5 w-3.5 text-wood" /> in-use = protected</span>}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const inUse = seedProps.some((p) => p.categoryId === c.id);
            return (
              <article key={c.id} className="overflow-hidden rounded-[22px] bg-mist">
                <span className="relative block aspect-[16/8]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
                </span>
                <div className="p-4">
                  <h3 className="font-bold text-ink">{c.name}</h3>
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-neutral-500">{c.description}</p>
                  <p className="mt-1 text-[12px] font-semibold text-neutral-400">{seedProps.filter((p) => p.categoryId === c.id).length} propertie(s){inUse ? " · in use" : ""}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => { setEditingId(c.id); setForm({ name: c.name, description: c.description, image: c.image }); }} className="rounded-full bg-white px-3.5 py-2 text-[12px] font-bold text-ink ring-1 ring-black/10 transition hover:bg-ink hover:text-white">Edit</button>
                    <ConfirmButton title="Delete this category?" message={`Delete “${c.name}”? ${inUse ? "It is currently in use and the server will block this." : ""}`} confirmLabel="Delete" danger onConfirm={() => remove(c)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">Delete</ConfirmButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {list.length === 0 && <EmptyState icon={Tags} title="No categories" text="Add the first category above." />}
      </Panel>
    </div>
  );
}

/* ---------------- Bookings (admin) ---------------- */
export function AdminBookings() {
  const [bookings, setBookings] = useApiList<BookingRec>("/api/admin/bookings", seedBookings);
  const [search, setSearch] = useState("");
  const [managerId, setManagerId] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [issues, setIssues] = useState<IssueRec[]>([]);

  useEffect(() => {
    (async () => {
      const data = await tryApi("/api/admin/issues");
      if (Array.isArray(data)) setIssues(data as IssueRec[]);
    })();
  }, []);

  const rows = bookings.filter((b) => {
    const cust = userName(b.customerId);
    if (search && !`${cust} ${b.customerId} ${b.id} ${b.propertyName}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (managerId && b.managerId !== managerId) return false;
    if (status && b.status !== status) return false;
    if (paymentStatus && b.paymentStatus !== paymentStatus) return false;
    if (from && b.checkIn < from) return false;
    if (to && b.checkOut > to) return false;
    return true;
  });
  const current = bookings.find((b) => b.id === expanded);
  const resolveIssue = async (issue: IssueRec) => {
    await tryApi(`/api/admin/issues/${issue.id}`, { method: "PATCH", body: JSON.stringify({ status: "resolved" }) });
    setIssues((prev) => prev.map((i) => i.id === issue.id ? { ...i, status: "resolved" } : i));
    toast.success("Issue marked resolved");
  };
  const cancelFraud = async (b: BookingRec) => {
    await tryApi(`/api/bookings/${b.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
    setBookings((prev) => prev.map((x) => x.id === b.id ? { ...x, status: "cancelled" } : x));
    toast.success("Fraudulent booking cancelled", { description: `${b.propertyName} · ${b.id}` });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Bookings" sub="Supervision view — approving requests stays the manager’s job. Flag or cancel fraud here." />
      <Panel
        title="All bookings" sub={`${rows.length} shown`}
        action={(
          <div className="flex flex-wrap gap-2">
            <label className="relative"><span className="sr-only">Search by customer</span><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer…" className="field w-48 py-2.5 pl-10" /></label>
            <select value={managerId} onChange={(e) => setManagerId(e.target.value)} className="field w-auto py-2.5" aria-label="Filter by manager">
              <option value="">All managers</option>
              {seedUsers.filter((u) => u.role === "manager").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="field w-auto py-2.5" aria-label="Filter by booking status">
              <option value="">Any status</option>
              {["pending", "confirmed", "preparation", "in_progress", "completed", "rejected", "cancelled"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
            <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="field w-auto py-2.5" aria-label="Filter by payment status">
              <option value="">Any payment</option>
              {["unpaid", "pending", "paid", "failed", "refunded"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field w-auto py-2.5" aria-label="Check-in from date" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field w-auto py-2.5" aria-label="Check-out to date" />
          </div>
        )}
      >
        <DataTable
          columns={[
            { key: "customer", label: "Customer", render: (b: BookingRec) => <strong className="text-ink">{userName(b.customerId)}</strong> },
            { key: "property", label: "Property", render: (b: BookingRec) => <span>{b.propertyName}<span className="block text-xs text-neutral-400">{userName(b.managerId)} · {formatDate(b.checkIn)} → {formatDate(b.checkOut)}</span></span> },
            { key: "total", label: "Total", render: (b: BookingRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(b.total)}</strong> },
            { key: "status", label: "Booking", render: (b: BookingRec) => <StatusBadge status={b.status} /> },
            { key: "payment", label: "Payment", render: (b: BookingRec) => <StatusBadge status={b.paymentStatus} /> },
            { key: "actions", label: "Supervise", render: (b: BookingRec) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setExpanded(expanded === b.id ? null : b.id)} className="rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe" aria-expanded={expanded === b.id}>Details</button>
                <button type="button" onClick={() => { setFlagged((prev) => { const next = new Set(prev); if (next.has(b.id)) next.delete(b.id); else next.add(b.id); return next; }); toast(flagged.has(b.id) ? "Unflagged booking" : "Booking flagged for review", { description: b.id }); }} aria-pressed={flagged.has(b.id)} className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold ring-1 transition", flagged.has(b.id) ? "bg-amber-500 text-white ring-amber-500" : "bg-amber-50 text-amber-700 ring-amber-200 hover:bg-amber-100")}>
                  <Flag className="h-3.5 w-3.5" /> {flagged.has(b.id) ? "Flagged" : "Flag"}
                </button>
                {["pending", "confirmed", "preparation"].includes(b.status) && (
                  <ConfirmButton title="Cancel fraudulent booking?" message={`${b.id} (${b.propertyName}) will be cancelled immediately. The customer gets no charge.`} confirmLabel="Cancel booking" danger onConfirm={() => cancelFraud(b)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">Cancel fraud</ConfirmButton>
                )}
              </span>) },
          ]}
          rows={rows}
          emptyTitle="No bookings match" emptyText="Loosen the filters to see the full platform picture."
        />
        {current && (
          <div className="mt-5 rounded-[20px] bg-mist p-5 text-sm">
            <p className="font-bold text-ink">{current.id} · {current.propertyName}</p>
            <p className="mt-1 text-neutral-600">{userName(current.customerId)} · {current.contactNumber} · {current.guests} guest(s) · {current.purpose} · {formatBDT(current.total)} ({current.nights}n)</p>
            <p className="mt-2 text-neutral-500">Features snapshot: {current.featuresSnapshot.map((f) => f.name).join(", ") || "—"}</p>
            {flagged.has(current.id) && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-white"><Flag className="h-3 w-3" /> Flagged for admin review</p>}
          </div>
        )}
      </Panel>

      <Panel title="Reported issues" sub="From customer booking pages — resolve when handled">
        <DataTable
          columns={[
            { key: "booking", label: "Booking", render: (i: IssueRec) => <span className="font-mono text-[12px] font-semibold text-ink">{i.bookingId}</span> },
            { key: "desc", label: "Issue", render: (i: IssueRec) => <span className="max-w-[420px] text-neutral-600">{i.description}</span> },
            { key: "status", label: "Status", render: (i: IssueRec) => <StatusBadge status={i.status} /> },
            { key: "action", label: "", render: (i: IssueRec) => i.status === "open" ? <button type="button" onClick={() => resolveIssue(i)} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-emerald-700">Mark resolved</button> : <span className="text-xs font-semibold text-emerald-600">Resolved</span> },
          ]}
          rows={issues}
          emptyTitle="No reported issues" emptyText="Customer reports from booking detail pages will appear here for handling."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Transactions ---------------- */
export function AdminTransactions() {
  const [payments, setPayments] = useApiList<PaymentRec>("/api/admin/transactions", seedPayments);
  const [bookings] = useApiList<BookingRec>("/api/admin/bookings", seedBookings);
  const [filter, setFilter] = useState("all");
  const rows = filter === "all" ? payments : payments.filter((p) => p.status === filter);
  const revenue = payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amountBDT, 0);
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");
  const bookingOf = (id: string) => bookings.find((b) => b.id === id);

  const refund = async (p: PaymentRec) => {
    await tryApi(`/api/payments/${p.txnId}/refund`, { method: "POST", body: JSON.stringify({}) });
    setPayments((prev) => prev.map((x) => x.txnId === p.txnId ? { ...x, status: "refunded" } : x));
    toast.success("Refund recorded", { description: `${p.txnId} · ${formatBDT(p.amountBDT)} (test mode)` });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Transactions" sub="Test-mode gateway records. Revenue counts paid only; refunds are recorded, never hidden." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Wallet} label="Total revenue" value={revenue} prefix="৳" delay={0} />
        <KpiCard icon={ReceiptText} label="Paid transactions" value={payments.filter((p) => p.status === "paid").length} delay={0.07} />
        <KpiCard icon={RotateCcw} label="Refunded" value={payments.filter((p) => p.status === "refunded").length} delay={0.14} />
        <KpiCard icon={ShieldAlert} label="Completed-but-unpaid" value={awaiting.length} sub={`${formatBDT(awaiting.reduce((a, b) => a + b.total, 0))} outstanding`} delay={0.21} />
      </div>
      <Panel
        title="All transactions" sub="BDT displayed · USD test charge at 120 BDT = 1 USD"
        action={(
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by transaction status">
            {["all", "paid", "pending", "failed", "refunded"].map((s) => (
              <button key={s} type="button" onClick={() => setFilter(s)} aria-pressed={filter === s} className={cn("rounded-full px-3.5 py-1.5 text-[12px] font-bold capitalize transition", filter === s ? "bg-ink text-white" : "bg-mist text-ink hover:bg-skyframe")}>{s}</button>
            ))}
          </div>
        )}
      >
        <DataTable
          columns={[
            { key: "txn", label: "Transaction", render: (p: PaymentRec) => <span className="font-mono text-[12px] font-semibold text-ink">{p.txnId}</span> },
            { key: "who", label: "Customer → Manager", render: (p: PaymentRec) => <span><span className="block font-semibold text-ink">{userName(p.customerId)}</span><span className="block text-xs text-neutral-400">via {userName(p.managerId)}{bookingOf(p.bookingId) ? ` · ${bookingOf(p.bookingId)!.propertyName}` : ""}</span></span> },
            { key: "amount", label: "Amount", render: (p: PaymentRec) => <span><strong className="text-ink">{formatBDT(p.amountBDT)}</strong><span className="block text-xs text-neutral-400">${(p.amountUSDcents / 100).toFixed(2)} test · {p.method}</span></span> },
            { key: "date", label: "Date", render: (p: PaymentRec) => formatDate(p.createdAt) },
            { key: "status", label: "Status", render: (p: PaymentRec) => <StatusBadge status={p.status} /> },
            { key: "action", label: "", render: (p: PaymentRec) => p.status === "paid" ? (
              <ConfirmButton title="Record a refund?" message={`${p.txnId} (${formatBDT(p.amountBDT)}) will be marked refunded in test mode. Revenue will drop accordingly.`} confirmLabel="Record refund" danger onConfirm={() => refund(p)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">Refund</ConfirmButton>
            ) : <span className="text-xs text-neutral-400">—</span> },
          ]}
          rows={rows}
          emptyTitle="No transactions in this filter" emptyText="Paid, pending, failed and refunded attempts all land here."
        />
      </Panel>
      <Panel title="Completed but unpaid" sub="Follow up with guests — payment opens only after checkout">
        <DataTable
          columns={[
            { key: "customer", label: "Customer", render: (b: BookingRec) => <strong className="text-ink">{userName(b.customerId)}</strong> },
            { key: "property", label: "Property", render: (b: BookingRec) => b.propertyName },
            { key: "manager", label: "Manager", render: (b: BookingRec) => userName(b.managerId) },
            { key: "due", label: "Due", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
          ]}
          rows={awaiting}
          emptyTitle="Nothing outstanding" emptyText="Every completed stay has settled."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Site content ---------------- */
export function AdminSiteContent() {
  const [content, setContent] = useState<SiteContent>(() => structuredClone(seedContent));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const local = localStorage.getItem("nh-site-content");
      if (local) setContent({ ...structuredClone(seedContent), ...(JSON.parse(local) as Partial<SiteContent>) });
    } catch { /* ignore */ }
    (async () => {
      const data = await tryApi("/api/admin/site-content");
      if (data && typeof data === "object") setContent({ ...structuredClone(seedContent), ...(data as Partial<SiteContent>) });
    })();
  }, []);

  const upload = async (file: File | undefined, apply: (url: string) => void) => {
    if (!file) return;
    try { apply(await fileToDataUrl(file)); }
    catch (e) { toast.error((e as Error).message); }
  };
  const move = (kind: "tour" | "book", idx: number, dir: 1 | -1) => {
    setContent((c) => {
      const j = idx + dir;
      if (kind === "tour") {
        if (j < 0 || j >= c.tourStages.length) return c;
        const arr = [...c.tourStages];
        [arr[idx], arr[j]] = [arr[j], arr[idx]];
        return { ...c, tourStages: arr };
      }
      if (j < 0 || j >= c.bookPages.length) return c;
      const arr = [...c.bookPages];
      [arr[idx], arr[j]] = [arr[j], arr[idx]];
      return { ...c, bookPages: arr };
    });
  };

  const save = async () => {
    setBusy(true);
    const res = await tryApi("/api/admin/site-content", { method: "PUT", body: JSON.stringify(content) });
    try { localStorage.setItem("nh-site-content", JSON.stringify(content)); } catch { /* ignore */ }
    setBusy(false);
    toast.success(res ? "Site content saved" : "Site content saved (demo mode)", { description: "Refresh the home page to see the new photos — no code edits needed." });
  };

  const imgField = (label: string, value: string, apply: (u: string) => void, id: string) => (
    <div className="flex flex-wrap items-center gap-3">
      {value ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={value} alt={label} className="h-16 w-28 shrink-0 rounded-[14px] object-cover ring-1 ring-black/10" /> : (
        <span className="grid h-16 w-28 shrink-0 place-items-center rounded-[14px] bg-mist px-2 text-center text-[10px] font-bold text-neutral-400">No photo — add URL or upload</span>
      )}
      <input value={value.startsWith("data:") ? "" : value} onChange={(e) => apply(e.target.value)} placeholder="Image URL…" className="field min-w-[180px] flex-1 py-2 text-[13px]" aria-label={`${label} URL`} id={id} />
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-wood">
        <Camera className="h-3.5 w-3.5" /> Upload
        <input type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0], apply)} aria-label={`Upload ${label}`} />
      </label>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageTitle title="Site content" sub="Every hero, tour and story photo on NenyaHome — replace, reorder and preview here. No code, no developer needed." />
      <Panel title="Hero" sub="The big house photo that overlaps the NenyaHome wordmark">
        <div className="space-y-4">
          {imgField("Hero photo", content.heroImage, (u) => setContent((c) => ({ ...c, heroImage: u })), "sc-hero")}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sc-badge" className="field-label">Badge count (e.g. +300)</label>
              <input id="sc-badge" value={content.heroBadgeCount} onChange={(e) => setContent((c) => ({ ...c, heroBadgeCount: e.target.value }))} className="field" />
            </div>
            <div>
              <label htmlFor="sc-stat" className="field-label">Featured stat (e.g. 274)</label>
              <input id="sc-stat" value={content.heroStat} onChange={(e) => setContent((c) => ({ ...c, heroStat: e.target.value }))} className="field" />
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Virtual tour stages" sub="Reorder with arrows — the scroll tour follows this order">
        <div className="space-y-3">
          {content.tourStages.map((s, i) => (
            <div key={s.key + i} className="rounded-[20px] bg-mist/70 p-4">
              <div className="mb-3 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{i + 1}</span>
                <input value={s.label} onChange={(e) => setContent((c) => ({ ...c, tourStages: c.tourStages.map((x, xi) => xi === i ? { ...x, label: e.target.value } : x) }))} className="field w-36 py-2 text-[13px]" aria-label={`Stage ${i + 1} label`} />
                <input value={s.title} onChange={(e) => setContent((c) => ({ ...c, tourStages: c.tourStages.map((x, xi) => xi === i ? { ...x, title: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`Stage ${i + 1} title`} />
                <button type="button" onClick={() => move("tour", i, -1)} disabled={i === 0} aria-label={`Move stage ${i + 1} up`} className="grid h-9 w-9 place-items-center rounded-full bg-white ring-1 ring-black/10 transition enabled:hover:bg-skyframe disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => move("tour", i, 1)} disabled={i === content.tourStages.length - 1} aria-label={`Move stage ${i + 1} down`} className="grid h-9 w-9 place-items-center rounded-full bg-white ring-1 ring-black/10 transition enabled:hover:bg-skyframe disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                {content.tourStages.length > 3 && (
                  <button type="button" onClick={() => setContent((c) => ({ ...c, tourStages: c.tourStages.filter((_, xi) => xi !== i) }))} aria-label={`Remove stage ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                )}
              </div>
              {imgField(`Tour stage ${i + 1} photo`, s.image, (u) => setContent((c) => ({ ...c, tourStages: c.tourStages.map((x, xi) => xi === i ? { ...x, image: u } : x) })), `sc-tour-${i}`)}
            </div>
          ))}
          <button type="button" onClick={() => setContent((c) => ({ ...c, tourStages: [...c.tourStages, { key: `stage-${Date.now()}`, label: "New stage", title: "A beautiful moment", text: "Describe this part of the walk-through.", image: "", marker: { x: 50, y: 50 }, focus: "the highlight" }] }))} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">
            <Plus className="h-4 w-4" /> Add tour stage
          </button>
        </div>
      </Panel>

      <Panel title="Story book pages" sub="The page-turning About section — images, titles and text">
        <div className="space-y-3">
          {content.bookPages.map((p, i) => (
            <div key={i} className="rounded-[20px] bg-mist/70 p-4">
              <div className="mb-3 flex items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-wood text-[12px] font-bold text-white">{i + 1}</span>
                <input value={p.title} onChange={(e) => setContent((c) => ({ ...c, bookPages: c.bookPages.map((x, xi) => xi === i ? { ...x, title: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`Book page ${i + 1} title`} />
                <button type="button" onClick={() => move("book", i, -1)} disabled={i === 0} aria-label={`Move book page ${i + 1} up`} className="grid h-9 w-9 place-items-center rounded-full bg-white ring-1 ring-black/10 transition enabled:hover:bg-skyframe disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => move("book", i, 1)} disabled={i === content.bookPages.length - 1} aria-label={`Move book page ${i + 1} down`} className="grid h-9 w-9 place-items-center rounded-full bg-white ring-1 ring-black/10 transition enabled:hover:bg-skyframe disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                {content.bookPages.length > 2 && (
                  <button type="button" onClick={() => setContent((c) => ({ ...c, bookPages: c.bookPages.filter((_, xi) => xi !== i) }))} aria-label={`Remove book page ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                )}
              </div>
              {imgField(`Book page ${i + 1} photo`, p.image, (u) => setContent((c) => ({ ...c, bookPages: c.bookPages.map((x, xi) => xi === i ? { ...x, image: u } : x) })), `sc-book-${i}`)}
              <textarea value={p.text} onChange={(e) => setContent((c) => ({ ...c, bookPages: c.bookPages.map((x, xi) => xi === i ? { ...x, text: e.target.value } : x) }))} rows={2} className="field field-textarea mt-3 resize-none text-[13px]" aria-label={`Book page ${i + 1} text`} />
            </div>
          ))}
          <button type="button" onClick={() => setContent((c) => ({ ...c, bookPages: [...c.bookPages, { title: "A new page", text: "Write this chapter of the NenyaHome story.", image: "" }] }))} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">
            <Plus className="h-4 w-4" /> Add book page
          </button>
        </div>
      </Panel>

      <Panel title="Hero scroll video" sub="The video that plays as visitors scroll the big hero photo — poster, files and hologram captions">
        <div className="space-y-4">
          <div>
            <p className="field-label">Video poster (first frame / fallback photo)</p>
            {imgField("Hero video poster", content.heroVideo?.poster ?? "", (u) => setContent((c) => ({ ...c, heroVideo: { ...(c.heroVideo ?? { poster: "", desktop: "", mobile: "" }), poster: u } })), "sc-hero-poster")}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sc-hero-desktop" className="field-label">Desktop video file URL</label>
              <input id="sc-hero-desktop" value={content.heroVideo?.desktop ?? ""} onChange={(e) => setContent((c) => ({ ...c, heroVideo: { ...(c.heroVideo ?? { poster: "", desktop: "", mobile: "" }), desktop: e.target.value } }))} className="field" placeholder="/hero/hero-1080.mp4" />
            </div>
            <div>
              <label htmlFor="sc-hero-mobile" className="field-label">Mobile video file URL</label>
              <input id="sc-hero-mobile" value={content.heroVideo?.mobile ?? ""} onChange={(e) => setContent((c) => ({ ...c, heroVideo: { ...(c.heroVideo ?? { poster: "", desktop: "", mobile: "" }), mobile: e.target.value } }))} className="field" placeholder="/hero/hero-720.mp4" />
            </div>
          </div>
          <div className="space-y-3">
            <p className="field-label">Hologram captions (scroll ranges in %, dot position in %)</p>
            {(content.heroCaptions ?? []).map((cap, i) => (
              <div key={i} className="rounded-[20px] bg-mist/70 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">{i + 1}</span>
                  <input type="number" min={0} max={100} value={Math.round(cap.start * 100)} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, start: Number(e.target.value) / 100 } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Caption ${i + 1} starts at percent`} />
                  <span className="text-neutral-400" aria-hidden>→</span>
                  <input type="number" min={0} max={100} value={Math.round(cap.end * 100)} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, end: Number(e.target.value) / 100 } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Caption ${i + 1} ends at percent`} />
                  <input value={cap.title} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, title: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`Caption ${i + 1} title`} />
                  <input type="number" min={0} max={100} value={cap.dotX} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, dotX: Number(e.target.value) } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Caption ${i + 1} dot x percent`} />
                  <input type="number" min={0} max={100} value={cap.dotY} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, dotY: Number(e.target.value) } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Caption ${i + 1} dot y percent`} />
                  {(content.heroCaptions ?? []).length > 1 && (
                    <button type="button" onClick={() => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).filter((_, xi) => xi !== i) }))} aria-label={`Remove caption ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                  )}
                </div>
                <input value={cap.text} onChange={(e) => setContent((c) => ({ ...c, heroCaptions: (c.heroCaptions ?? []).map((x, xi) => xi === i ? { ...x, text: e.target.value } : x) }))} className="field mt-3 py-2 text-[13px]" aria-label={`Caption ${i + 1} text`} />
              </div>
            ))}
            <button type="button" onClick={() => setContent((c) => { const arr = c.heroCaptions ?? []; const last = arr[arr.length - 1]; const start = last ? last.end : 0; return { ...c, heroCaptions: [...arr, { start, end: Math.min(1, start + 0.12), title: "New moment", text: "Describe what is visible here.", dotX: 50, dotY: 50 }] }; })} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood"><Plus className="h-4 w-4" /> Add caption</button>
          </div>
        </div>
      </Panel>

      <Panel title="Home discovery sections" sub="Hotspot photo & pins, day/night photo, lifestyle gallery, trust line and FAQ — all editable here">
        <div className="space-y-6">
          <div>
            <p className="field-label">Hotspot section — main photo</p>
            {imgField("Hotspot main photo", content.hotspotImage ?? "", (u) => setContent((c) => ({ ...c, hotspotImage: u })), "sc-hotspot-main")}
          </div>
          <div className="space-y-3">
            <p className="field-label">Hotspot pins (position % on the photo)</p>
            {(content.hotspotPins ?? []).map((pin, i) => (
              <div key={i} className="rounded-[20px] bg-mist/70 p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <input value={pin.label} onChange={(e) => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).map((x, xi) => xi === i ? { ...x, label: e.target.value } : x) }))} className="field w-32 py-2 text-[13px]" aria-label={`Pin ${i + 1} label`} />
                  <input type="number" min={0} max={100} value={pin.x} onChange={(e) => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).map((x, xi) => xi === i ? { ...x, x: Number(e.target.value) } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Pin ${i + 1} x percent`} />
                  <input type="number" min={0} max={100} value={pin.y} onChange={(e) => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).map((x, xi) => xi === i ? { ...x, y: Number(e.target.value) } : x) }))} className="field w-20 py-2 text-[13px]" aria-label={`Pin ${i + 1} y percent`} />
                  <input value={pin.text} onChange={(e) => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).map((x, xi) => xi === i ? { ...x, text: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`Pin ${i + 1} text`} />
                  {(content.hotspotPins ?? []).length > 1 && (
                    <button type="button" onClick={() => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).filter((_, xi) => xi !== i) }))} aria-label={`Remove pin ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                  )}
                </div>
                {imgField(`Pin ${i + 1} photo`, pin.image, (u) => setContent((c) => ({ ...c, hotspotPins: (c.hotspotPins ?? []).map((x, xi) => xi === i ? { ...x, image: u } : x) })), `sc-pin-${i}`)}
              </div>
            ))}
          </div>
          <div>
            <p className="field-label">Day/night section photo</p>
            {imgField("Day and night photo", content.dayNightImage ?? "", (u) => setContent((c) => ({ ...c, dayNightImage: u })), "sc-daynight")}
          </div>
          <div className="space-y-3">
            <p className="field-label">Life at NenyaHome gallery</p>
            {(content.lifeGallery ?? []).map((item, i) => (
              <div key={i} className="rounded-[20px] bg-mist/70 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <input value={item.caption} onChange={(e) => setContent((c) => ({ ...c, lifeGallery: (c.lifeGallery ?? []).map((x, xi) => xi === i ? { ...x, caption: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`Gallery photo ${i + 1} caption`} />
                  {(content.lifeGallery ?? []).length > 1 && (
                    <button type="button" onClick={() => setContent((c) => ({ ...c, lifeGallery: (c.lifeGallery ?? []).filter((_, xi) => xi !== i) }))} aria-label={`Remove gallery photo ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                  )}
                </div>
                {imgField(`Gallery photo ${i + 1}`, item.image, (u) => setContent((c) => ({ ...c, lifeGallery: (c.lifeGallery ?? []).map((x, xi) => xi === i ? { ...x, image: u } : x) })), `sc-life-${i}`)}
              </div>
            ))}
            <button type="button" onClick={() => setContent((c) => ({ ...c, lifeGallery: [...(c.lifeGallery ?? []), { image: "", caption: "A new moment" }] }))} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood"><Plus className="h-4 w-4" /> Add gallery photo</button>
          </div>
          <div>
            <label htmlFor="sc-marquee" className="field-label">Trust marquee points (one per line)</label>
            <textarea id="sc-marquee" value={(content.marqueePoints ?? []).join("\n")} onChange={(e) => setContent((c) => ({ ...c, marqueePoints: e.target.value.split("\n") }))} rows={4} className="field field-textarea resize-none text-[13px]" />
          </div>
          <div className="space-y-3">
            <p className="field-label">FAQ items</p>
            {(content.faqItems ?? []).map((item, i) => (
              <div key={i} className="rounded-[20px] bg-mist/70 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <input value={item.q} onChange={(e) => setContent((c) => ({ ...c, faqItems: (c.faqItems ?? []).map((x, xi) => xi === i ? { ...x, q: e.target.value } : x) }))} className="field flex-1 py-2 text-[13px]" aria-label={`FAQ ${i + 1} question`} />
                  {(content.faqItems ?? []).length > 1 && (
                    <button type="button" onClick={() => setContent((c) => ({ ...c, faqItems: (c.faqItems ?? []).filter((_, xi) => xi !== i) }))} aria-label={`Remove FAQ ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
                  )}
                </div>
                <textarea value={item.a} onChange={(e) => setContent((c) => ({ ...c, faqItems: (c.faqItems ?? []).map((x, xi) => xi === i ? { ...x, a: e.target.value } : x) }))} rows={3} className="field field-textarea resize-none text-[13px]" aria-label={`FAQ ${i + 1} answer`} />
              </div>
            ))}
            <button type="button" onClick={() => setContent((c) => ({ ...c, faqItems: [...(c.faqItems ?? []), { q: "New question", a: "Write the answer here." }] }))} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood"><Plus className="h-4 w-4" /> Add FAQ</button>
          </div>
        </div>
      </Panel>

      <Panel title="Plan your stay calendar photos" sub="The photo strip on each page of the home-page desk calendar">
        <div className="space-y-3">
          {(content.calendarPhotos ?? []).map((img, i) => (
            <div key={i} className="flex items-center gap-2 rounded-[20px] bg-mist/70 p-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-wood text-[12px] font-bold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1">{imgField(`Calendar photo ${i + 1}`, img, (u) => setContent((c) => ({ ...c, calendarPhotos: (c.calendarPhotos ?? []).map((x, xi) => xi === i ? u : x) })), `sc-cal-${i}`)}</div>
              {(content.calendarPhotos ?? []).length > 1 && (
                <button type="button" onClick={() => setContent((c) => ({ ...c, calendarPhotos: (c.calendarPhotos ?? []).filter((_, xi) => xi !== i) }))} aria-label={`Remove calendar photo ${i + 1}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><X className="h-4 w-4" /></button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => setContent((c) => ({ ...c, calendarPhotos: [...(c.calendarPhotos ?? []), ""] }))} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood"><Plus className="h-4 w-4" /> Add calendar photo</button>
        </div>
      </Panel>

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="wood" size="lg" onClick={save} disabled={busy}><Save className="h-4 w-4" /> {busy ? "Saving…" : "Save site content"}</Button>
        <Button type="button" variant="outline" size="lg" onClick={() => { setContent(structuredClone(seedContent)); toast.info("Reset to the original photos"); }}><RotateCcw className="h-4 w-4" /> Reset to originals</Button>
        <Button asChild variant="mist" size="lg"><Link href="/">Preview home page</Link></Button>
      </div>
      <p className="text-[12px] text-neutral-400">Uploads are validated (image type, max 2 MB) and previewed instantly. Site-level photos live in data on the server — managers manage only their own property photos.</p>
    </div>
  );
}
