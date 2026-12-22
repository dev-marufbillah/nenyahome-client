"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  Building2, CalendarCheck2, CheckCircle2, Wallet, Hourglass, ReceiptText, Plus, Trash2, Pencil,
  Eye, EyeOff, Camera, X, ArrowRight, KeyRound, Users, MapPin, Save, ShieldCheck, Images, Banknote,
} from "lucide-react";
import {
  businesses as seedBusinesses, categories, properties as seedProperties, seedBookings, seedPayments,
  users as seedUsers, type BookingRec, type FeatureRec, type PaymentRec, type PropertyRec,
} from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatBDT, formatDate } from "@/lib/utils";
import { Button } from "../ui/button";
import { ConfirmButton, DataTable, EmptyState, KpiCard, MonthlyRevenueChart, PageTitle, Panel, StatusBadge, StatusDonut, useApiList } from "./ui";
import { cn } from "@/lib/utils";
import CalendarFlip from "../CalendarFlip";

export async function fileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file (JPG, PNG or WebP).");
  if (file.size > 2 * 1024 * 1024) throw new Error("Image must be under 2 MB.");
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("Could not read that image."));
    r.readAsDataURL(file);
  });
}

export function useManagerBookings(): [BookingRec[], React.Dispatch<React.SetStateAction<BookingRec[]>>] {
  const { user } = useAuth();
  const fallback = useMemo(() => seedBookings.filter((b) => b.managerId === (user?.id?.startsWith("u-") ? user.id : (user?.email === "manager2@nenyahome.com" ? "u-manager-2" : "u-manager-1"))), [user?.id, user?.email]);
  const [list, setList] = useState<BookingRec[]>(fallback);
  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch<BookingRec[]>("/api/bookings/manager");
        if (Array.isArray(data) && data.length) setList(data);
      } catch { /* seed fallback */ }
    })();
  }, []);
  return [list, setList];
}

const customerName = (id: string, known?: string) => known || seedUsers.find((u) => u.id === id)?.name || "NenyaHome guest";
const propOf = (b: BookingRec) => seedProperties.find((p) => p.id === b.propertyId);

async function patchBookingStatus(setter: React.Dispatch<React.SetStateAction<BookingRec[]>>, id: string, status: BookingRec["status"], successMsg: string) {
  try { await apiFetch(`/api/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); } catch { /* demo fallback */ }
  setter((prev) => prev.map((b) => b.id === id ? { ...b, status } : b));
  toast.success(successMsg);
}

export function ManagerOverview() {
  const { user } = useAuth();
  const myId = user?.id || "";
  const [bookings] = useManagerBookings();
  // Offline fallback mirrors the seed manager by email; the live API (real
  // Better Auth ids) replaces it as soon as it answers.
  const legacyId = user?.email === "manager2@nenyahome.com" ? "u-manager-2" : "u-manager-1";
  const [myProps, setMyProps] = useState<PropertyRec[]>(() => seedProperties.filter((p) => p.managerId === legacyId));
  const [myPayments, setMyPayments] = useState<PaymentRec[]>(() => seedPayments.filter((p) => p.managerId === legacyId));
  useEffect(() => {
    (async () => {
      try {
        const props = await apiFetch<PropertyRec[]>("/api/properties");
        if (Array.isArray(props)) setMyProps(props.filter((p) => p.managerId === myId));
      } catch { /* keep seed fallback */ }
      try {
        const pays = await apiFetch<PaymentRec[]>("/api/payments");
        if (Array.isArray(pays)) setMyPayments(pays);
      } catch { /* keep seed fallback */ }
    })();
  }, [myId]);
  const revenue = myPayments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amountBDT, 0);
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");
  const statusData = ["pending", "confirmed", "preparation", "in_progress", "completed", "rejected", "cancelled"]
    .map((s) => ({ name: s, value: bookings.filter((b) => b.status === s).length }));

  return (
    <div className="space-y-6">
      <PageTitle title={`Hello, ${user?.name.split(" ")[0] || "partner"}`} sub="Your properties, requests, stays and revenue — fixed prices, guests pay after checkout." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Building2} label="My properties" value={myProps.length} delay={0} />
        <KpiCard icon={CalendarCheck2} label="Requests (pending)" value={bookings.filter((b) => b.status === "pending").length} sub={`${bookings.length} total bookings`} delay={0.07} />
        <KpiCard icon={KeyRound} label="Confirmed & ongoing" value={bookings.filter((b) => ["confirmed", "preparation", "in_progress"].includes(b.status)).length} delay={0.14} />
        <KpiCard icon={CheckCircle2} label="Completed stays" value={bookings.filter((b) => b.status === "completed").length} delay={0.21} />
        <KpiCard icon={Wallet} label="Revenue received" value={revenue} prefix="৳" sub="paid transactions only" delay={0.28} />
        <KpiCard icon={ReceiptText} label="Successful transactions" value={myPayments.filter((p) => p.status === "paid").length} delay={0.35} />
        <KpiCard icon={Hourglass} label="Awaiting payment" value={awaiting.length} sub={`${formatBDT(awaiting.reduce((a, b) => a + b.total, 0))} from guests`} delay={0.42} />
        <KpiCard icon={Users} label="Guests hosted" value={bookings.reduce((a, b) => a + b.guests, 0)} suffix="+" delay={0.49} />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Revenue by month" sub="Paid transactions (BDT)" className="xl:col-span-8">
          <MonthlyRevenueChart payments={myPayments} />
        </Panel>
        <Panel title="Booking statuses" sub="Your pipeline at a glance" className="xl:col-span-4">
          <StatusDonut data={statusData} />
        </Panel>
      </div>
      <Panel title="Latest requests" sub="Accept or reject from Booking Requests" action={<Button asChild variant="mist" size="sm"><Link href="/dashboard/manager/bookings">Manage requests <ArrowRight className="h-4 w-4" /></Link></Button>}>
        <DataTable
          columns={[
            { key: "customer", label: "Customer", render: (b: BookingRec) => <strong className="text-ink">{customerName(b.customerId, b.customerName)}</strong> },
            { key: "property", label: "Property", render: (b: BookingRec) => b.propertyName },
            { key: "dates", label: "Dates", render: (b: BookingRec) => `${formatDate(b.checkIn)} → ${formatDate(b.checkOut)}` },
            { key: "total", label: "Total", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
            { key: "status", label: "Status", render: (b: BookingRec) => <StatusBadge status={b.status} /> },
          ]}
          rows={bookings.slice(0, 5)}
          emptyTitle="No requests yet" emptyText="New booking requests will land here the moment guests submit them."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Property editor (create + edit, features inline) ---------------- */
interface EditorForm {
  name: string; description: string; categoryId: string; location: string;
  pricePerNight: string; minNights: string; maxGuests: string; bedrooms: string; bathrooms: string; sizeSqft: string;
  houseRules: string; additionalInfo: string; isPublished: boolean;
}
export function ManagerPropertyEditor({ initial, onSaved, onCancel }: { initial?: PropertyRec | null; onSaved: (p: PropertyRec, isEdit: boolean) => void; onCancel?: () => void }) {
  const { user } = useAuth();
  const isEdit = !!initial?.id;
  const [form, setForm] = useState<EditorForm>(() => initial ? {
    name: initial.name, description: initial.description, categoryId: initial.categoryId, location: initial.location,
    pricePerNight: String(initial.pricePerNight), minNights: String(initial.minNights), maxGuests: String(initial.maxGuests),
    bedrooms: String(initial.bedrooms), bathrooms: String(initial.bathrooms), sizeSqft: String(initial.sizeSqft),
    houseRules: initial.houseRules, additionalInfo: initial.additionalInfo, isPublished: initial.isPublished,
  } : {
    name: "", description: "", categoryId: "cat-apartment", location: "", pricePerNight: "10000", minNights: "1",
    maxGuests: "4", bedrooms: "2", bathrooms: "1", sizeSqft: "1200", houseRules: "", additionalInfo: "", isPublished: true,
  });
  const [images, setImages] = useState<string[]>(initial?.images || []);
  const [blockedDates, setBlockedDates] = useState<string[]>(initial?.blockedDates || []);
  const [urlDraft, setUrlDraft] = useState("");
  const [features, setFeatures] = useState<FeatureRec[]>(initial?.features ? structuredClone(initial.features) : [
    { name: "", description: "", category: "Amenity" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof EditorForm, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const addImages = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await fileToDataUrl(f));
      setImages((prev) => [...prev, ...urls]);
      setError(null);
    } catch (e) { setError((e as Error).message); }
  };
  const addFeatureImage = async (idx: number, file: File | undefined) => {
    if (!file) return;
    try {
      const url = await fileToDataUrl(file);
      setFeatures((prev) => prev.map((f, i) => i === idx ? { ...f, image: url } : f));
    } catch (e) { setError((e as Error).message); }
  };
  const setFeature = (idx: number, patch: Partial<FeatureRec>) => setFeatures((prev) => prev.map((f, i) => i === idx ? { ...f, ...patch } : f));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const price = Number(form.pricePerNight);
    if (form.name.trim().length < 3) return setError("Property name needs at least 3 characters.");
    if (form.description.trim().length < 20) return setError("Description must be at least 20 characters — guests deserve detail.");
    if (!form.location.trim()) return setError("Add the location (area/city).");
    if (!Number.isFinite(price) || price <= 0) return setError("Price per night must be a positive BDT amount.");
    if (images.length === 0) return setError("Add at least one photo — URL or upload with preview above.");
    const cleanFeatures = features.filter((f) => f.name.trim());
    if (cleanFeatures.some((f) => !f.description.trim())) return setError("Every feature needs a short description (or remove it).");
    const payload = {
      name: form.name.trim(), description: form.description.trim(), categoryId: form.categoryId, location: form.location.trim(),
      pricePerNight: price, minNights: Math.max(1, Number(form.minNights) || 1), maxGuests: Math.max(1, Number(form.maxGuests) || 1),
      bedrooms: Math.max(0, Number(form.bedrooms) || 0), bathrooms: Math.max(0, Number(form.bathrooms) || 0),
      sizeSqft: Math.max(1, Number(form.sizeSqft) || 1), images, features: cleanFeatures,
      houseRules: form.houseRules, additionalInfo: form.additionalInfo, isPublished: form.isPublished, blockedDates,
    };
    setBusy(true);
    let saved: PropertyRec | null = null;
    try {
      saved = await apiFetch<PropertyRec>(isEdit ? `/api/admin/properties/${initial!.id}` : "/api/admin/properties", {
        method: isEdit ? "PATCH" : "POST", body: JSON.stringify(payload),
      });
    } catch { /* demo fallback below */ }
    if (!saved) {
      const biz = seedBusinesses.find((b) => b.ownerId === (user?.id?.startsWith("u-") ? user.id : (user?.email === "manager2@nenyahome.com" ? "u-manager-2" : "u-manager-1")));
      saved = {
        id: initial?.id || `p-${Date.now().toString(36)}`, slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        ...payload, category: categories.find((c) => c.id === payload.categoryId)?.name || "Home",
        managerId: initial?.managerId || user?.id || "u-manager-1", businessName: initial?.businessName || biz?.name || "NenyaHome Partner",
        isArchived: false, createdAt: initial?.createdAt || new Date().toISOString(),
      };
      toast.success(isEdit ? "Property updated (demo mode)" : "Property published (demo mode)", { description: "Saved locally — connect the API/Atlas to persist server-side." });
    } else {
      toast.success(isEdit ? "Property updated" : "Property published", { description: `${saved.name} · ${formatBDT(saved.pricePerNight)}/night` });
    }
    setBusy(false);
    onSaved(saved, isEdit);
  };

  return (
    <form onSubmit={submit} className="space-y-6" aria-label={isEdit ? `Edit ${initial?.name}` : "Add a property"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="pf-name" className="field-label">Property name</label>
          <input id="pf-name" value={form.name} onChange={(e) => set("name", e.target.value)} className="field" placeholder="e.g. Dhanmondi Lake Family Apartment" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pf-desc" className="field-label">Description</label>
          <textarea id="pf-desc" rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className="field field-textarea resize-none" placeholder="What makes this home special? Light, views, who it suits…" />
        </div>
        <div>
          <label htmlFor="pf-cat" className="field-label">Category</label>
          <select id="pf-cat" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="field">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="pf-loc" className="field-label">Location</label>
          <input id="pf-loc" value={form.location} onChange={(e) => set("location", e.target.value)} className="field" placeholder="e.g. Dhanmondi, Dhaka" />
        </div>
        <div>
          <label htmlFor="pf-price" className="field-label">Price per night (BDT)</label>
          <input id="pf-price" type="number" min={1} inputMode="numeric" value={form.pricePerNight} onChange={(e) => set("pricePerNight", e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="pf-avail" className="field-label">Availability</label>
          <select id="pf-avail" value={form.isPublished ? "published" : "hidden"} onChange={(e) => set("isPublished", e.target.value === "published")} className="field">
            <option value="published">Published (visible to guests)</option>
            <option value="hidden">Hidden (draft)</option>
          </select>
        </div>
        {([
          ["minNights", "Minimum nights"], ["maxGuests", "Maximum guests"], ["bedrooms", "Bedrooms"], ["bathrooms", "Bathrooms"], ["sizeSqft", "Size (sqft)"],
        ] as [keyof EditorForm, string][]).map(([key, label]) => (
          <div key={key}>
            <label htmlFor={`pf-${key}`} className="field-label">{label}</label>
            <input id={`pf-${key}`} type="number" min={key === "minNights" || key === "maxGuests" ? 1 : 0} value={String(form[key])} onChange={(e) => set(key, e.target.value)} className="field" />
          </div>
        ))}
      </div>

      {/* Images with preview + validation */}
      <fieldset className="rounded-[22px] bg-mist/70 p-4">
        <legend className="flex items-center gap-2 px-1 text-sm font-bold text-ink"><Images className="h-4 w-4 text-wood" /> Photos <span className="font-normal text-neutral-400">— upload (type/size validated, auto-preview) or paste URLs. First photo is the cover.</span></legend>
        {images.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {images.map((src, i) => (
              <span key={i} className="group relative h-24 w-32 overflow-hidden rounded-[16px] ring-1 ring-black/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Property photo ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">COVER</span>}
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setImages((prev) => prev.filter((_, x) => x !== i))} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink text-white opacity-0 transition group-hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
              </span>
            ))}
          </div>
        ) : (
          <p className="rounded-[16px] border-2 border-dashed border-neutral-300 bg-white px-4 py-6 text-center text-[13px] font-semibold text-neutral-400">No photos yet — guests choose with their eyes first. Add at least one.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-wood">
            <Camera className="h-4 w-4" /> Upload photos
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void addImages(e.target.files)} aria-label="Upload property photos" />
          </label>
          <input value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} placeholder="…or paste an image URL (Unsplash etc.)" className="field min-w-[200px] flex-1" aria-label="Photo URL" />
          <button type="button" onClick={() => { if (/^https?:\/\//.test(urlDraft)) { setImages((p) => [...p, urlDraft]); setUrlDraft(""); } else setError("Paste a full https:// image URL."); }} className="rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-ink ring-1 ring-black/10 transition hover:bg-skyframe">Add URL</button>
        </div>
      </fieldset>

      {/* Features inline */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-ink">Included features <span className="font-normal text-neutral-400">— managed right here in the property form</span></legend>
        {features.map((f, i) => (
          <div key={i} className="rounded-[20px] bg-mist/70 p-4">
            <div className="grid gap-3 sm:grid-cols-12">
              <input value={f.name} onChange={(e) => setFeature(i, { name: e.target.value })} placeholder="Feature name (e.g. Private pool)" className="field sm:col-span-4" aria-label={`Feature ${i + 1} name`} />
              <select value={f.category} onChange={(e) => setFeature(i, { category: e.target.value as FeatureRec["category"] })} className="field sm:col-span-2" aria-label={`Feature ${i + 1} category`}>
                {["Interior", "Exterior", "Amenity", "Nearby"].map((c) => <option key={c}>{c}</option>)}
              </select>
              <input value={f.description} onChange={(e) => setFeature(i, { description: e.target.value })} placeholder="Short description" className="field sm:col-span-6" aria-label={`Feature ${i + 1} description`} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {f.image ? (
                <span className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.image} alt="" className="h-10 w-16 rounded-[10px] object-cover ring-1 ring-black/10" />
                  <button type="button" onClick={() => setFeature(i, { image: undefined })} className="text-[12px] font-bold text-red-600">Remove image</button>
                </span>
              ) : (
                <>
                  <input value={f.image || ""} onChange={(e) => setFeature(i, { image: e.target.value || undefined })} placeholder="Optional image URL" className="field min-w-[180px] flex-1 py-2 text-[13px]" aria-label={`Feature ${i + 1} image URL`} />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-bold text-ink ring-1 ring-black/10 transition hover:bg-skyframe">
                    <Camera className="h-3.5 w-3.5" /> Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void addFeatureImage(i, e.target.files?.[0])} aria-label={`Upload image for feature ${i + 1}`} />
                  </label>
                </>
              )}
              <button type="button" onClick={() => setFeatures((prev) => prev.filter((_, x) => x !== i))} aria-label={`Remove feature ${i + 1}`} className="ml-auto inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setFeatures((prev) => [...prev, { name: "", description: "", category: "Amenity" }])} className="inline-flex items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2.5 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">
          <Plus className="h-4 w-4" /> Add a feature
        </button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pf-rules" className="field-label">House rules</label>
          <textarea id="pf-rules" rows={3} value={form.houseRules} onChange={(e) => set("houseRules", e.target.value)} className="field field-textarea resize-none" placeholder="Quiet hours, check-in time, events…" />
        </div>
        <div>
          <label htmlFor="pf-info" className="field-label">Additional information</label>
          <textarea id="pf-info" rows={3} value={form.additionalInfo} onChange={(e) => set("additionalInfo", e.target.value)} className="field field-textarea resize-none" placeholder="Caretaker, pickup, extras…" />
        </div>
      </div>

      <fieldset className="rounded-[20px] bg-mist/60 p-4">
        <legend className="flex items-center gap-2 px-1 text-sm font-bold text-ink"><CalendarCheck2 className="h-4 w-4 text-wood" /> Blocked dates <span className="font-normal text-neutral-400">— tap dates to block them off; guests can never book these days</span></legend>
        <div className="mt-3">
          <CalendarFlip
            compact
            photos={images}
            mode="blocked"
            value={{ checkIn: null, checkOut: null }}
            onChange={() => undefined}
            blockedDates={blockedDates}
            onBlockedChange={setBlockedDates}
          />
        </div>
      </fieldset>

      {error && <p className="rounded-[16px] bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 ring-1 ring-red-200" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="wood" size="lg" disabled={busy}><Save className="h-4 w-4" /> {busy ? "Saving…" : isEdit ? "Save changes" : "Publish property"}</Button>
        {onCancel && <Button type="button" variant="outline" size="lg" onClick={onCancel}>Cancel</Button>}
      </div>
      <p className="text-[12px] text-neutral-400">Prices are fixed nightly BDT rates. Guests pay after completion — bookings snapshot these details.</p>
    </form>
  );
}

/* ---------------- My properties ---------------- */
export function ManagerProperties() {
  const { user } = useAuth();
  const myId = user?.id || "u-manager-1";
  const [list, setList] = useState<PropertyRec[]>(() => seedProperties.filter((p) => p.managerId === myId));
  const [editing, setEditing] = useState<PropertyRec | "new" | null>(null);

  useEffect(() => {
    try {
      const local = JSON.parse(localStorage.getItem("nh-manager-properties") || "[]") as PropertyRec[];
      if (local.length) setList((prev) => [...local.filter((p) => p.managerId === myId), ...prev.filter((x) => !local.some((l) => l.id === x.id))]);
    } catch { /* ignore */ }
    (async () => {
      try {
        const data = await apiFetch<PropertyRec[]>("/api/admin/properties");
        if (Array.isArray(data) && data.length) setList(data.filter((p) => p.managerId === myId));
      } catch { /* seed stands */ }
    })();
  }, [myId]);

  const saved = (p: PropertyRec, isEdit: boolean) => {
    setList((prev) => isEdit ? prev.map((x) => x.id === p.id ? p : x) : [p, ...prev]);
    try {
      const local = JSON.parse(localStorage.getItem("nh-manager-properties") || "[]") as PropertyRec[];
      const next = isEdit ? local.map((x) => x.id === p.id ? p : x) : [p, ...local.filter((x) => x.id !== p.id)];
      localStorage.setItem("nh-manager-properties", JSON.stringify(next));
    } catch { /* ignore */ }
    setEditing(null);
  };

  const togglePublished = async (p: PropertyRec) => {
    try { await apiFetch(`/api/admin/properties/${p.id}`, { method: "PATCH", body: JSON.stringify({ isPublished: !p.isPublished }) }); } catch { /* local */ }
    setList((prev) => prev.map((x) => x.id === p.id ? { ...x, isPublished: !x.isPublished } : x));
    toast.success(p.isPublished ? "Property hidden from guests" : "Property published");
  };
  const archive = async (p: PropertyRec) => {
    try { await apiFetch(`/api/admin/properties/${p.id}`, { method: "DELETE" }); } catch { /* local */ }
    setList((prev) => prev.filter((x) => x.id !== p.id));
    toast.success("Property archived", { description: "It has bookings, so it was archived — never hard-deleted." });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="My properties" sub="You see and edit only your own homes. Features are managed inside the form." />
      {(editing === "new" || editing) && (
        <Panel title={editing === "new" ? "Add a property" : `Editing ${editing.name}`} sub="Changes go live for guests as soon as you save.">
          <ManagerPropertyEditor key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? null : editing} onSaved={saved} onCancel={() => setEditing(null)} />
        </Panel>
      )}
      <Panel
        title="Published & draft homes" sub={`${list.length} propert${list.length === 1 ? "y" : "ies"}`}
        action={<Button variant="wood" size="sm" onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Add property</Button>}
      >
        <DataTable
          columns={[
            { key: "property", label: "Property", render: (p: PropertyRec) => (
              <span className="flex items-center gap-3">
                <span className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-[12px]"><Image src={p.images[0]} alt="" fill sizes="72px" className="object-cover" /></span>
                <span><Link href={`/properties/${p.id}`} className="font-bold text-ink hover:text-wood">{p.name}</Link><span className="flex items-center gap-1 text-xs text-neutral-400"><MapPin className="h-3 w-3" />{p.location}</span></span>
              </span>) },
            { key: "price", label: "Price/night", render: (p: PropertyRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(p.pricePerNight)}</strong> },
            { key: "status", label: "Visibility", render: (p: PropertyRec) => <StatusBadge status={p.isPublished ? "paid" : "cancelled"} /> },
            { key: "actions", label: "Actions", render: (p: PropertyRec) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setEditing(p)} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-wood"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                <button type="button" onClick={() => togglePublished(p)} className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe">{p.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {p.isPublished ? "Hide" : "Show"}</button>
                <ConfirmButton title="Archive this property?" message={`${p.name} will be archived, not deleted, because booking history must stay intact.`} confirmLabel="Archive it" danger onConfirm={() => archive(p)} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">
                  Archive
                </ConfirmButton>
              </span>) },
          ]}
          rows={list}
          emptyTitle="No properties yet" emptyText="Publish your first home — with real photos and a full feature list guests can trust."
        />
      </Panel>
    </div>
  );
}

/* ---------------- Booking requests ---------------- */
export function ManagerBookings() {
  const [bookings, setBookings] = useManagerBookings();
  const [expanded, setExpanded] = useState<string | null>(null);
  const current = bookings.find((b) => b.id === expanded);

  return (
    <div className="space-y-6">
      <PageTitle title="Booking requests" sub="Accept or reject pending requests. Prices are fixed — no editing, no negotiation." />
      <Panel title="All requests" sub={`${bookings.length} booking(s) for your properties`}>
        <DataTable
          columns={[
            { key: "customer", label: "Customer", render: (b: BookingRec) => <span><strong className="block text-ink">{customerName(b.customerId, b.customerName)}</strong><span className="text-xs text-neutral-400">{b.contactNumber}</span></span> },
            { key: "property", label: "Property", render: (b: BookingRec) => <span className="font-semibold text-ink">{b.propertyName}</span> },
            { key: "dates", label: "Dates · guests", render: (b: BookingRec) => <span className="whitespace-nowrap">{formatDate(b.checkIn)} → {formatDate(b.checkOut)}<span className="block text-xs text-neutral-400">{b.guests} guest(s) · {b.purpose}</span></span> },
            { key: "location", label: "Location", render: (b: BookingRec) => propOf(b)?.location || "—" },
            { key: "total", label: "Total", render: (b: BookingRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(b.total)}</strong> },
            { key: "status", label: "Status", render: (b: BookingRec) => (
              <span className="flex flex-col items-start gap-1">
                <StatusBadge status={b.status} />
                {b.status === "completed" && (b.paymentStatus === "paid"
                  ? <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">Paid ✓</span>
                  : <span className="whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">Awaiting guest payment</span>)}
              </span>) },
            { key: "actions", label: "Actions", render: (b: BookingRec) => (
              <span className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setExpanded(expanded === b.id ? null : b.id)} className="rounded-full bg-mist px-3.5 py-2 text-[12px] font-bold text-ink transition hover:bg-skyframe" aria-expanded={expanded === b.id}>Details</button>
                {b.status === "pending" && (
                  <>
                    <button type="button" onClick={() => patchBookingStatus(setBookings, b.id, "confirmed", "Booking confirmed — guest notified")} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-emerald-700">Accept</button>
                    <ConfirmButton title="Reject this request?" message={`${customerName(b.customerId, b.customerName)} will be notified. No payment was taken, so nothing to refund.`} confirmLabel="Reject booking" danger onConfirm={() => patchBookingStatus(setBookings, b.id, "rejected", "Booking rejected")} className="rounded-full bg-red-50 px-3.5 py-2 text-[12px] font-bold text-red-600 ring-1 ring-red-200 transition hover:bg-red-600 hover:text-white">
                      Reject
                    </ConfirmButton>
                  </>
                )}
              </span>) },
          ]}
          rows={bookings}
          emptyTitle="No booking requests yet" emptyText="When guests book your homes, requests appear here instantly."
        />
      </Panel>
      {current && (
        <Panel title={`Request ${current.id}`} sub={`${current.propertyName} · ${customerName(current.customerId, current.customerName)}`}>
          <div className="grid gap-5 sm:grid-cols-2">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Dates</dt><dd className="font-semibold text-ink">{formatDate(current.checkIn)} → {formatDate(current.checkOut)} ({current.nights}n)</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Guests / purpose</dt><dd className="font-semibold text-ink">{current.guests} · {current.purpose}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Contact</dt><dd className="font-semibold text-ink">{current.contactNumber}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Total (fixed)</dt><dd className="font-bold text-ink">{formatBDT(current.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Status</dt><dd><StatusBadge status={current.status} /></dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Payment</dt><dd className="font-semibold text-ink">{current.paymentStatus === "paid" ? "Paid ✓" : current.status === "completed" ? "Awaiting guest payment" : "Not due yet"}</dd></div>
            </dl>
            <div>
              <p className="text-[12px] font-bold uppercase tracking-wide text-wood">Special requirements</p>
              <p className="mt-1 text-sm text-neutral-600">{current.specialRequirements || "None provided."}</p>
              <p className="mt-4 text-[12px] font-bold uppercase tracking-wide text-wood">Included features</p>
              <ul className="mt-1.5 space-y-1 text-sm text-neutral-600">
                {current.featuresSnapshot.map((f) => <li key={f.name} className="flex gap-1.5"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-wood" />{f.name}</li>)}
              </ul>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}

/* ---------------- Stays ---------------- */
const NEXT_STEP: Partial<Record<BookingRec["status"], { to: BookingRec["status"]; label: string }>> = {
  confirmed: { to: "preparation", label: "Mark Preparation" },
  preparation: { to: "in_progress", label: "Guest Checked In" },
  in_progress: { to: "completed", label: "Mark Completed" },
};

export function ManagerStays() {
  const [bookings, setBookings] = useManagerBookings();
  const groups: { title: string; sub: string; rows: BookingRec[] }[] = [
    { title: "Upcoming", sub: "Confirmed — readying soon", rows: bookings.filter((b) => b.status === "confirmed") },
    { title: "Ongoing", sub: "Preparation or guest in-house", rows: bookings.filter((b) => b.status === "preparation" || b.status === "in_progress") },
    { title: "Completed", sub: "Checked out — payment now open for the guest", rows: bookings.filter((b) => b.status === "completed") },
  ];
  return (
    <div className="space-y-6">
      <PageTitle title="Stays" sub="Walk each confirmed booking forward: Preparation → In Progress → Completed. There is no “mark as paid” — guests pay you through NenyaHome after checkout." />
      {groups.map((g) => (
        <Panel key={g.title} title={g.title} sub={`${g.sub} · ${g.rows.length} stay(s)`}>
          <DataTable
            columns={[
              { key: "customer", label: "Customer", render: (b: BookingRec) => <span><strong className="block text-ink">{customerName(b.customerId, b.customerName)}</strong><span className="text-xs text-neutral-400">{b.contactNumber}</span></span> },
              { key: "property", label: "Property · location", render: (b: BookingRec) => <span><span className="block font-semibold text-ink">{b.propertyName}</span><span className="text-xs text-neutral-400">{propOf(b)?.location}</span></span> },
              { key: "dates", label: "Dates · guests", render: (b: BookingRec) => <span className="whitespace-nowrap">{formatDate(b.checkIn)} → {formatDate(b.checkOut)}<span className="block text-xs text-neutral-400">{b.guests} guest(s)</span></span> },
              { key: "total", label: "Total", render: (b: BookingRec) => <strong className="whitespace-nowrap text-ink">{formatBDT(b.total)}</strong> },
              { key: "status", label: "Stage", render: (b: BookingRec) => <StatusBadge status={b.status} /> },
              { key: "advance", label: "Advance stay", render: (b: BookingRec) => {
                const next = NEXT_STEP[b.status];
                return next ? (
                  <button type="button" onClick={() => patchBookingStatus(setBookings, b.id, next.to, `${b.propertyName} → ${next.to.replace(/_/g, " ")}`)} className="whitespace-nowrap rounded-full bg-ink px-4 py-2 text-[12px] font-bold text-white transition hover:bg-wood">{next.label}</button>
                ) : <span className="text-xs font-semibold text-neutral-400">{b.status === "completed" ? (b.paymentStatus === "paid" ? "Paid ✓" : "Awaiting guest payment") : "—"}</span>;
              } },
            ]}
            rows={g.rows}
            emptyTitle={`No ${g.title.toLowerCase()} stays right now`} emptyText="Stays will group here as managers confirm and progress bookings."
          />
        </Panel>
      ))}
    </div>
  );
}

/* ---------------- Payments ---------------- */
export function ManagerPayments() {
  const { user } = useAuth();
  const myId = user?.id || "u-manager-1";
  const fallback = useMemo(() => seedPayments.filter((p) => p.managerId === myId), [myId]);
  const [payments] = useApiList<PaymentRec>("/api/payments", fallback);
  const [bookings] = useManagerBookings();
  const received = payments.filter((p) => p.status === "paid").reduce((a, p) => a + p.amountBDT, 0);
  const awaiting = bookings.filter((b) => b.status === "completed" && b.paymentStatus !== "paid");
  const pending = payments.filter((p) => p.status === "pending");

  return (
    <div className="space-y-6">
      <PageTitle title="Payments & revenue" sub="Revenue counts paid transactions only. Guests pay after checkout — you never mark a booking paid yourself." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Wallet} label="Revenue received" value={received} prefix="৳" delay={0} />
        <KpiCard icon={ReceiptText} label="Successful transactions" value={payments.filter((p) => p.status === "paid").length} delay={0.07} />
        <KpiCard icon={Hourglass} label="Pending attempts" value={pending.length} sub={`${formatBDT(pending.reduce((a, p) => a + p.amountBDT, 0))} in flight`} delay={0.14} />
        <KpiCard icon={Banknote} label="Awaiting guest payment" value={awaiting.length} sub={`${formatBDT(awaiting.reduce((a, b) => a + b.total, 0))} due`} delay={0.21} />
      </div>
      <Panel title="Awaiting payment" sub="Completed stays whose guests haven’t paid yet (test mode)">
        <DataTable
          columns={[
            { key: "customer", label: "Customer", render: (b: BookingRec) => <strong className="text-ink">{customerName(b.customerId, b.customerName)}</strong> },
            { key: "property", label: "Property", render: (b: BookingRec) => b.propertyName },
            { key: "dates", label: "Stay", render: (b: BookingRec) => `${formatDate(b.checkIn)} → ${formatDate(b.checkOut)}` },
            { key: "amount", label: "Amount due", render: (b: BookingRec) => <strong className="text-ink">{formatBDT(b.total)}</strong> },
          ]}
          rows={awaiting}
          emptyTitle="All completed stays are paid" emptyText="Beautiful — every completed stay has settled in full."
        />
      </Panel>
      <Panel title="Transactions" sub="Test mode · BDT shown, USD charged at 120 BDT = 1 USD (Stripe test)">
        <DataTable
          columns={[
            { key: "txn", label: "Transaction", render: (p: PaymentRec) => <span className="font-mono text-[12px] font-semibold text-ink">{p.txnId}</span> },
            { key: "customer", label: "Customer", render: (p: PaymentRec) => customerName(p.customerId, p.customerName) },
            { key: "amount", label: "Amount", render: (p: PaymentRec) => <span><strong className="text-ink">{formatBDT(p.amountBDT)}</strong><span className="block text-xs text-neutral-400">${(p.amountUSDcents / 100).toFixed(2)} test</span></span> },
            { key: "method", label: "Method", render: (p: PaymentRec) => <span className="capitalize">{p.method} · {p.gateway}</span> },
            { key: "date", label: "Date", render: (p: PaymentRec) => formatDate(p.createdAt) },
            { key: "status", label: "Status", render: (p: PaymentRec) => <StatusBadge status={p.status} /> },
          ]}
          rows={payments}
          emptyTitle="No transactions yet" emptyText="Paid stays will appear here as revenue."
        />
      </Panel>
    </div>
  );
}
/* ---------------- Profile & business ---------------- */
export function ManagerProfile() {
  const { user, setUser } = useAuth();
  const bizSeed = seedBusinesses.find((b) => b.ownerId === user?.id);
  const [biz, setBiz] = useState({ name: bizSeed?.name || "", description: bizSeed?.description || "", contact: bizSeed?.contact || user?.contact || "", address: bizSeed?.address || "", image: bizSeed?.image || "" });
  const [name, setName] = useState(user?.name || "");
  const [contact, setContact] = useState(user?.contact || "");
  const [imgError, setImgError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const local = JSON.parse(localStorage.getItem("nh-manager-business") || "null");
      if (local) setBiz(local);
    } catch { /* ignore */ }
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try { const url = await fileToDataUrl(file); setBiz((b) => ({ ...b, image: url })); setImgError(null); }
    catch (e) { setImgError((e as Error).message); }
  };

  const saveAll = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) { toast.error("Please enter your name."); return; }
    if (biz.name.trim().length < 2) { toast.error("Business name is required."); return; }
    if (user) setUser({ ...user, name: name.trim(), contact: contact.trim() });
    try { localStorage.setItem("nh-manager-business", JSON.stringify(biz)); } catch { /* ignore */ }
    toast.success("Profile & business saved", { description: "Guests will see this business identity on your properties." });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Profile & business" sub="Your personal identity plus the verified business guests book with." />
      <form onSubmit={saveAll} className="grid items-start gap-6 xl:grid-cols-12">
        <Panel title="Business profile" sub="Shown on every property you manage" className="xl:col-span-7">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              {biz.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={biz.image} alt="Business" className="h-20 w-20 rounded-[22px] object-cover ring-1 ring-black/10" /> : (
                <span className="grid h-20 w-20 place-items-center rounded-[22px] bg-ink text-white"><Building2 className="h-8 w-8" /></span>
              )}
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-dashed border-neutral-300 px-4 py-2 text-[13px] font-bold text-ink transition hover:border-wood hover:text-wood">
                  <Camera className="h-4 w-4" /> Business image
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} aria-label="Upload business image" />
                </label>
                <p className="mt-1.5 text-[11px] text-neutral-400">Image only · max 2 MB · previewed instantly.</p>
                {imgError && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{imgError}</p>}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="biz-name" className="field-label">Business name</label>
                <input id="biz-name" value={biz.name} onChange={(e) => setBiz({ ...biz, name: e.target.value })} className="field" />
              </div>
              <div>
                <label htmlFor="biz-contact" className="field-label">Business contact</label>
                <input id="biz-contact" value={biz.contact} onChange={(e) => setBiz({ ...biz, contact: e.target.value })} className="field" />
              </div>
            </div>
            <div>
              <label htmlFor="biz-address" className="field-label">Business address</label>
              <input id="biz-address" value={biz.address} onChange={(e) => setBiz({ ...biz, address: e.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor="biz-desc" className="field-label">Business description</label>
              <textarea id="biz-desc" rows={4} value={biz.description} onChange={(e) => setBiz({ ...biz, description: e.target.value })} className="field field-textarea resize-none" />
            </div>
          </div>
        </Panel>

        <Panel title="Personal profile" sub="You, the manager behind the business" className="xl:col-span-5">
          <div className="space-y-4">
            <div>
              <label htmlFor="mp-name" className="field-label">Your name</label>
              <input id="mp-name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="mp-contact" className="field-label">Contact number</label>
              <input id="mp-contact" value={contact} onChange={(e) => setContact(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="mp-email" className="field-label">Email (fixed)</label>
              <input id="mp-email" value={user?.email || ""} readOnly className="field bg-mist text-neutral-500" />
            </div>
            <p className="flex items-center gap-2 rounded-[16px] bg-mist px-4 py-3 text-[13px] font-semibold text-neutral-600"><ShieldCheck className="h-4 w-4 text-wood" /> Role: Property Manager · Status: Active</p>
          </div>
        </Panel>

        <div className="xl:col-span-12">
          <Button type="submit" variant="wood" size="lg"><Save className="h-4 w-4" /> Save profile &amp; business</Button>
        </div>
      </form>
      {seedProperties.filter((p) => p.managerId === user?.id).length === 0 && (
        <EmptyState icon={Building2} title="No properties under this business yet" text="Add your first property and it will carry this business identity." action={<Button asChild variant="wood"><Link href="/dashboard/manager/properties">Add a property <ArrowRight className="h-4 w-4" /></Link></Button>} />
      )}
    </div>
  );
}
