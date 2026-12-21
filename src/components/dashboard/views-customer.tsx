"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  CalendarCheck2, Clock3, BadgeCheck, CheckCircle2, Wallet, Hourglass, Banknote, ReceiptText,
  Heart, MapPin, Users, ArrowRight, Camera, Save, ShieldCheck, CalendarClock,
} from "lucide-react";
import {
  properties as seedProperties, seedBookings, seedPayments, users as seedUsers, businesses,
  type BookingRec, type PaymentRec,
} from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatBDT, formatDate } from "@/lib/utils";
import PropertyCard from "@/components/PropertyCard";
import { Button } from "../ui/button";
import { ConfirmButton, DataTable, EmptyState, KpiCard, MonthlyRevenueChart, PageTitle, Panel, StatusBadge, StatusDonut, useApiList } from "./ui";
import { cn } from "@/lib/utils";

/* ---------------- shared helpers ---------------- */
export function useMyBookings(): [BookingRec[], React.Dispatch<React.SetStateAction<BookingRec[]>>] {
  const { user } = useAuth();
  const fallback = useMemo(() => seedBookings.filter((b) => b.customerId === "u-customer"), []);
  const [list, setList] = useState<BookingRec[]>(fallback);
  useEffect(() => {
    if (!user) return;
    let local: BookingRec[] = [];
    try { local = JSON.parse(localStorage.getItem("nh-my-bookings") || "[]") as BookingRec[]; } catch { /* ignore */ }
    const mine = local.filter((b) => b.customerId === user.id);
    setList((prev) => {
      const ids = new Set(prev.map((b) => b.id));
      return [...prev.filter((b) => b.customerId === user.id), ...mine.filter((b) => !ids.has(b.id))];
    });
    (async () => {
      try {
        const data = await apiFetch<BookingRec[]>("/api/bookings/mine", {}, 6000);
        if (Array.isArray(data) && data.length) {
          // Merge server bookings with locally-saved ones (server copy wins
          // on duplicate ids so status changes from managers show through).
          setList(() => {
            const byId = new Map<string, BookingRec>();
            for (const b of mine) byId.set(b.id, b);
            for (const b of data) byId.set(b.id, b);
            return Array.from(byId.values());
          });
        }
      } catch { /* seed + local fallback stands */ }
    })();
  }, [user]);
  return [list, setList];
}

const propOf = (b: BookingRec) => seedProperties.find((p) => p.id === b.propertyId);

export function PayNowButton({ booking, className }: { booking: BookingRec; className?: string }) {
  const [busy, setBusy] = useState(false);
  const pay = async () => {
    setBusy(true);
    try {
      const data = await apiFetch<{ url: string; txnId: string; mock?: boolean }>("/api/payments/create-session", {
        method: "POST", body: JSON.stringify({ bookingId: booking.id }),
      });
      let target = data.url;
      try {
        const u = new URL(data.url, window.location.origin);
        // Same-origin (mock success page) -> use path only. External (real Stripe checkout) -> keep absolute URL.
        target = u.origin === window.location.origin ? `${u.pathname}${u.search}${u.hash}` : data.url;
      } catch { /* keep absolute */ }
      toast.info("Redirecting to secure checkout…", { description: "Test mode — no real money moves." });
      window.location.href = target;
    } catch (e) {
      const msg = (e as Error).message || "";
      if (/fetch|network|load failed/i.test(msg)) {
        const txn = `txn_${Date.now().toString(36)}`;
        window.location.href = `/dashboard/customer/payments/success?bookingId=${booking.id}&txn=${txn}&session_id=mock_${txn}&mock=1`;
      } else {
        toast.error("Payment could not start", { description: msg });
        setBusy(false);
      }
    }
  };
  return (
    <button type="button" onClick={pay} disabled={busy} className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-wood px-5 text-[13px] font-bold text-white shadow-soft transition hover:bg-ink disabled:opacity-50", className)}>
      <Banknote className="h-4 w-4" /> {busy ? "Redirecting…" : "Pay Now"}
    </button>
  );
}

/* ---------------- Overview ---------------- */
export function CustomerOverview() {
  const { user } = useAuth();
  const [bookings] = useMyBookings();
  const payments = seedPayments.filter((p) => p.customerId === (user?.id || "u-customer"));
  const paidTotal = bookings.filter((b) => b.paymentStatus === "paid").reduce((a, b) => a + b.total, 0);
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");
  const statusData = ["pending", "confirmed", "preparation", "in_progress", "completed", "rejected", "cancelled"]
    .map((s) => ({ name: s, value: bookings.filter((b) => b.status === s).length }));

  return (
    <div className="space-y-6">
      <PageTitle title={`Hello, ${user?.name.split(" ")[0] || "traveller"}`} sub="Your stays, quotations and payments — pay only after checkout, always." />
      {awaiting.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-[24px] bg-amber-50 px-5 py-4 ring-1 ring-amber-200" role="status">
          <Wallet className="h-6 w-6 text-amber-600" />
          <p className="flex-1 text-sm text-amber-900"><strong>Awaiting payment:</strong> {awaiting.length} completed stay(s) totalling <strong>{formatBDT(awaiting.reduce((a, b) => a + b.total, 0))}</strong>. Payment opens only now that your stays are complete.</p>
          <PayNowButton booking={awaiting[0]} />
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard icon={CalendarCheck2} label="Total bookings" value={bookings.length} delay={0} />
        <KpiCard icon={Hourglass} label="Pending requests" value={bookings.filter((b) => b.status === "pending").length} delay={0.07} />
        <KpiCard icon={BadgeCheck} label="Confirmed & upcoming" value={bookings.filter((b) => ["confirmed", "preparation", "in_progress"].includes(b.status)).length} delay={0.14} />
        <KpiCard icon={CheckCircle2} label="Completed stays" value={bookings.filter((b) => b.status === "completed").length} delay={0.21} />
        <KpiCard icon={Wallet} label="Total paid" value={paidTotal} prefix="৳" sub="after completed stays" delay={0.28} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Booking status" sub="Where every request stands right now" className="xl:col-span-4">
          <StatusDonut data={statusData} />
        </Panel>
        <Panel title="Payments by month" sub="Money paid after completed stays (BDT)" className="xl:col-span-8">
          <MonthlyRevenueChart payments={payments} />
        </Panel>
      </div>
      <Panel title="Recent bookings" sub="Your latest requests and stays" action={<Button asChild variant="mist" size="sm"><Link href="/dashboard/customer/bookings">View all <ArrowRight className="h-4 w-4" /></Link></Button>}>
        <DataTable
          columns={[
            { key: "property", label: "Property", render: (b: BookingRec) => (
              <span className="flex items-center gap-3">
                {propOf(b)?.images[0] && <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-[12px]"><Image src={propOf(b)!.images[0]} alt="" fill sizes="64px" className="object-cover" /></span>}
                <span><span className="block font-bold text-ink">{b.propertyName}</span><span className="block text-xs text-neutral-400">{formatDate(b.checkIn)} → {formatDate(b.checkOut)}</span></span>
              </span>) },
            { key: "guests", label: "Guests", render: (b: BookingRec) => b.guests },
            { key: "total", label: "Total", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
            { key: "status", label: "Booking", render: (b: BookingRec) => <StatusBadge status={b.status} /> },
            { key: "payment", label: "Payment", render: (b: BookingRec) => <StatusBadge status={b.paymentStatus === "unpaid" && b.status === "completed" ? "awaiting" : b.paymentStatus} /> },
            { key: "action", label: "", render: (b: BookingRec) => <Link href={`/dashboard/customer/bookings/${b.id}`} className="font-bold text-wood hover:text-ink">Details</Link> },
          ]}
          rows={bookings.slice(0, 5)}
          emptyTitle="No bookings yet" emptyText="Your future bookings will appear here. Explore verified homes to make the first one."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Bookings list ---------------- */
export function CustomerBookings() {
  const [bookings, setBookings] = useMyBookings();
  const cancel = async (b: BookingRec) => {
    try { await apiFetch(`/api/bookings/${b.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) }, 5000); } catch { /* local fallback */ }
    setBookings((prev) => prev.map((x) => x.id === b.id ? { ...x, status: "cancelled" } : x));
    toast.success("Booking cancelled", { description: "No charge — payment was never taken." });
  };
  return (
    <div className="space-y-6">
      <PageTitle title="My bookings" sub="Pending requests can be cancelled free. Payment appears only after a stay completes." />
      <Panel title="All bookings" sub={`${bookings.length} booking(s)`}>
        <DataTable
          columns={[
            { key: "property", label: "Property", render: (b: BookingRec) => (
              <span className="flex items-center gap-3">
                {propOf(b)?.images[0] && <span className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-[12px]"><Image src={propOf(b)!.images[0]} alt="" fill sizes="72px" className="object-cover" /></span>}
                <span><span className="block font-bold text-ink">{b.propertyName}</span><span className="flex items-center gap-1 text-xs text-neutral-400"><MapPin className="h-3 w-3" />{propOf(b)?.location}</span></span>
              </span>) },
            { key: "dates", label: "Dates", render: (b: BookingRec) => <span className="whitespace-nowrap">{formatDate(b.checkIn)}<br /><span className="text-neutral-400">→ {formatDate(b.checkOut)} · {b.nights}n</span></span> },
            { key: "guests", label: "Guests", render: (b: BookingRec) => <span className="inline-flex items-center gap-1"><Users className="h-4 w-4 text-wood" />{b.guests}</span> },
            { key: "total", label: "Total", render: (b: BookingRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(b.total)}</strong> },
            { key: "status", label: "Booking", render: (b: BookingRec) => <StatusBadge status={b.status} /> },
            { key: "payment", label: "Payment", render: (b: BookingRec) => <StatusBadge status={b.paymentStatus === "unpaid" && b.status === "completed" ? "awaiting" : b.paymentStatus} /> },
            { key: "actions", label: "Actions", render: (b: BookingRec) => (
              <span className="flex flex-wrap items-center gap-2">
                <Link href={`/dashboard/customer/bookings/${b.id}`} className="rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-ink hover:text-white">Details</Link>
                {b.status === "completed" && b.paymentStatus !== "paid" && <PayNowButton booking={b} />}
                {b.status === "pending" && (
                  <ConfirmButton title="Cancel this booking?" message={`${b.propertyName} is still pending manager confirmation. Cancelling is free — nothing was paid.`} confirmLabel="Yes, cancel" danger onConfirm={() => cancel(b)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">
                    Cancel
                  </ConfirmButton>
                )}
              </span>) },
          ]}
          rows={bookings}
          emptyTitle="No bookings yet" emptyText="When you book a NenyaHome, it will be tracked here from quotation to checkout."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Explore ---------------- */
export function CustomerExplore() {
  return (
    <div className="space-y-6">
      <PageTitle title="Explore properties" sub="Published NenyaHomes from verified partners. Open a home to walk through it, then book." />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {seedProperties.filter((p) => p.isPublished).map((p) => <PropertyCard key={p.id} property={p} />)}
      </div>
    </div>
  );
}

/* ---------------- Payments ---------------- */
export function CustomerPayments() {
  const { user } = useAuth();
  const fallback = useMemo(() => seedPayments.filter((p) => p.customerId === (user?.id || "u-customer")), [user?.id]);
  const [payments] = useApiList<PaymentRec>("/api/payments", fallback);
  const [bookings] = useMyBookings();
  const [filter, setFilter] = useState<string>("all");
  const rows = filter === "all" ? payments : payments.filter((p) => p.status === filter);
  const paidTotal = payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amountBDT, 0);
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");

  return (
    <div className="space-y-6">
      <PageTitle title="Payments" sub="You pay only after a stay is completed. Every attempt is stored — retry safely, never double-pay." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Wallet} label="Total paid" value={paidTotal} prefix="৳" delay={0} />
        <KpiCard icon={ReceiptText} label="Transactions" value={payments.length} delay={0.07} />
        <KpiCard icon={Hourglass} label="Awaiting payment" value={awaiting.length} sub={`${formatBDT(awaiting.reduce((a, b) => a + b.total, 0))} due`} delay={0.14} />
        <KpiCard icon={ShieldCheck} label="Mode" value={1} suffix="" sub="Stripe test — no real money" delay={0.21} />
      </div>

      <Panel title="Completed stays awaiting payment" sub="Pay Now appears only for your completed, unpaid bookings">
        <DataTable
          columns={[
            { key: "property", label: "Property", render: (b: BookingRec) => <span className="font-bold text-ink">{b.propertyName}</span> },
            { key: "dates", label: "Stay", render: (b: BookingRec) => `${formatDate(b.checkIn)} → ${formatDate(b.checkOut)}` },
            { key: "total", label: "Amount due", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
            { key: "action", label: "", render: (b: BookingRec) => <PayNowButton booking={b} /> },
          ]}
          rows={awaiting}
          emptyTitle="Nothing awaiting payment" emptyText="When a stay completes, its payment will wait for you here — not a minute before."
        />
      </Panel>

      <Panel
        title="Transaction history" sub="Test mode · amounts shown in BDT, charged in USD at 120 BDT = 1 USD"
        action={(
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter transactions by status">
            {["all", "paid", "pending", "failed", "refunded"].map((s) => (
              <button key={s} type="button" onClick={() => setFilter(s)} aria-pressed={filter === s} className={cn("rounded-full px-3.5 py-1.5 text-[12px] font-bold capitalize transition", filter === s ? "bg-ink text-white" : "bg-mist text-ink hover:bg-skyframe")}>{s}</button>
            ))}
          </div>
        )}
      >
        <DataTable
          columns={[
            { key: "txn", label: "Transaction", render: (p: PaymentRec) => <span className="font-mono text-[12px] font-semibold text-ink">{p.txnId}</span> },
            { key: "booking", label: "Booking", render: (p: PaymentRec) => { const b = bookings.find((x) => x.id === p.bookingId); return b ? <Link className="font-semibold text-wood hover:text-ink" href={`/dashboard/customer/bookings/${b.id}`}>{b.propertyName}</Link> : p.bookingId; } },
            { key: "amount", label: "Amount", render: (p: PaymentRec) => <span><strong className="text-ink">{formatBDT(p.amountBDT)}</strong><span className="block text-xs text-neutral-400">${(p.amountUSDcents / 100).toFixed(2)} test</span></span> },
            { key: "method", label: "Method", render: (p: PaymentRec) => <span className="capitalize">{p.method} · {p.gateway}</span> },
            { key: "date", label: "Date", render: (p: PaymentRec) => formatDate(p.createdAt) },
            { key: "status", label: "Status", render: (p: PaymentRec) => <StatusBadge status={p.status} /> },
          ]}
          rows={rows}
          emptyTitle="No transactions in this filter" emptyText="Completed, paid stays create transactions here automatically."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Wishlist ---------------- */
export function CustomerWishlist() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try { setIds(JSON.parse(localStorage.getItem("nh-wishlist") || "[]") as string[]); } catch { setIds([]); }
  }, []);
  const homes = seedProperties.filter((p) => ids.includes(p.id));
  return (
    <div className="space-y-6">
      <PageTitle title="Wishlist" sub="Homes you’ve saved with the heart — they stay on this device, no account sync needed yet." />
      {homes.length === 0 ? (
        <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any property card and it will wait for you here." action={<Button asChild variant="wood"><Link href="/dashboard/customer/properties">Explore properties <ArrowRight className="h-4 w-4" /></Link></Button>} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {homes.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      )}
    </div>
  );
}

/* ---------------- Profile ---------------- */
export function CustomerProfile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [contact, setContact] = useState(user?.contact || "");
  const [image, setImage] = useState(user?.image || "");
  const [imgError, setImgError] = useState<string | null>(null);
  useEffect(() => { if (user) { setName(user.name); setContact(user.contact || ""); setImage(user.image || ""); } }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFile = (file: File | undefined) => {
    setImgError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) { setImgError("Please choose an image file."); return; }
    if (file.size > 2 * 1024 * 1024) { setImgError("Image must be under 2 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (name.trim().length < 2) { toast.error("Please enter your name."); return; }
    setUser({ ...user, name: name.trim(), contact: contact.trim(), image: image || undefined });
    toast.success("Profile saved", { description: "Your NenyaHome profile is up to date on this device." });
  };

  const member = seedUsers.find((u) => u.id === user?.id);
  const myBusiness = businesses.find((b) => b.ownerId === user?.id);

  return (
    <div className="space-y-6">
      <PageTitle title="My profile" sub="How partners and our team see you across NenyaHome." />
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Personal profile" sub="Name, photo and contact number" className="xl:col-span-7">
          <form onSubmit={save} className="space-y-5">
            <div className="flex items-center gap-4">
              {image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="Your profile" className="h-20 w-20 rounded-full object-cover ring-2 ring-skyframe" /> : (
                <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-xl font-bold text-white">{(user?.name || "N").split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              )}
              <div>
                <label htmlFor="pf-photo" className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">
                  <Camera className="h-4 w-4" /> Upload photo
                </label>
                <input id="pf-photo" type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                <p className="mt-1.5 text-[11px] text-neutral-400">Images only, max 2 MB. Preview updates instantly.</p>
                {imgError && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{imgError}</p>}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-name" className="field-label">Full name</label>
                <input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="pf-contact" className="field-label">Contact number</label>
                <input id="pf-contact" value={contact} onChange={(e) => setContact(e.target.value)} className="field" placeholder="+880 1XXX-XXXXXX" />
              </div>
            </div>
            <div>
              <label htmlFor="pf-email" className="field-label">Email <span className="font-normal text-neutral-400">(account identity — fixed)</span></label>
              <input id="pf-email" value={user?.email || ""} readOnly className="field bg-mist text-neutral-500" />
            </div>
            <Button type="submit" variant="wood"><Save className="h-4 w-4" /> Save profile</Button>
          </form>
        </Panel>

        <Panel title="Account information" sub="Assigned by NenyaHome — never editable from sign-up" className="xl:col-span-5">
          <dl className="space-y-3.5 text-sm">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3"><dt className="text-neutral-500">Role</dt><dd><StatusBadge status={user?.role === "admin" ? "paid" : user?.role === "manager" ? "confirmed" : "pending"} /><span className="ml-2 font-bold capitalize text-ink">{user?.role}</span></dd></div>
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3"><dt className="text-neutral-500">Status</dt><dd className="font-bold text-emerald-600">Active</dd></div>
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3"><dt className="flex items-center gap-1.5 text-neutral-500"><CalendarClock className="h-4 w-4 text-wood" /> Member since</dt><dd className="font-semibold text-ink">{member ? formatDate(member.createdAt) : "Recently joined"}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-neutral-500">Account ID</dt><dd className="font-mono text-[12px] font-semibold text-ink">{user?.id}</dd></div>
          </dl>
          {myBusiness && (
            <div className="mt-5 rounded-[20px] bg-mist p-4">
              <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-wood"><ShieldCheck className="h-4 w-4" /> Verified business</p>
              <p className="mt-1 font-bold text-ink">{myBusiness.name}</p>
              <p className="text-[13px] text-neutral-500">{myBusiness.address}</p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
