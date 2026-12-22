"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarDays, Users, CheckCircle2, Minus, Plus, ShieldCheck, Clock3 } from "lucide-react";
import type { BookingRec, PropertyRec } from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatBDT, nightsBetween, todayISO } from "@/lib/utils";
import { Button } from "./ui/button";
import CalendarFlip from "./CalendarFlip";

export default function BookingForm({ property }: { property: PropertyRec }) {
  const { user } = useAuth();
  const router = useRouter();
  const [created, setCreated] = useState<BookingRec | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const schema = useMemo(() => z.object({
    checkIn: z.string().min(1, "Choose a check-in date."),
    checkOut: z.string().min(1, "Choose a check-out date."),
    guests: z.number().int().min(1, "At least 1 guest.").max(property.maxGuests, `This home sleeps maximum ${property.maxGuests} guests.`),
    purpose: z.enum(["family holiday", "corporate retreat", "celebration", "other"]),
    contactNumber: z.string().min(6, "Enter a contact number we can reach."),
    specialRequirements: z.string().max(500, "Keep it under 500 characters.").optional(),
  }).superRefine((d, ctx) => {
    const today = todayISO();
    if (d.checkIn < today) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["checkIn"], message: "Check-in cannot be in the past." });
    const n = nightsBetween(d.checkIn, d.checkOut);
    if (!Number.isFinite(n) || n <= 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["checkOut"], message: "Check-out must be after check-in." });
    else if (n < property.minNights) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["checkOut"], message: `Minimum stay is ${property.minNights} night(s).` });
  }), [property.maxGuests, property.minNights]);

  type Values = z.infer<typeof schema>;
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { guests: 2, purpose: "family holiday", contactNumber: user?.contact || "", specialRequirements: "" },
  });

  const checkIn = watch("checkIn"), checkOut = watch("checkOut"), guests = watch("guests");
  const syncCalendar = (r: { checkIn: string | null; checkOut: string | null }) => {
    setValue("checkIn", r.checkIn ?? "", { shouldValidate: true });
    setValue("checkOut", r.checkOut ?? "", { shouldValidate: true });
  };
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const validNights = nights > 0 ? nights : 0;
  const total = validNights * property.pricePerNight;

  const onSubmit = async (values: Values) => {
    if (!user) {
      toast.error("Please log in to book this home.", { description: "It takes 30 seconds — then you return here to finish." });
      router.push(`/login?redirect=/properties/${property.id}%23book`);
      return;
    }
    setSubmitting(true);
    const payload = { propertyId: property.id, checkIn: values.checkIn, checkOut: values.checkOut, guests: values.guests, purpose: values.purpose, contactNumber: values.contactNumber, specialRequirements: values.specialRequirements || undefined };
    try {
      const booking = await apiFetch<BookingRec>("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
      // Keep a local copy too, so "My bookings" always shows this booking
      // even if the API instance serving the list differs (demo hosting).
      try {
        const mine = JSON.parse(localStorage.getItem("nh-my-bookings") || "[]") as BookingRec[];
        if (!mine.some((b) => b.id === booking.id)) {
          localStorage.setItem("nh-my-bookings", JSON.stringify([booking, ...mine]));
        }
      } catch { /* ignore */ }
      setCreated(booking);
      toast.success("Quotation ready!", { description: `Server total ${formatBDT(booking.total)} · waiting for manager confirmation.` });
    } catch (e) {
      const msg = (e as Error).message || "";
      const networkDown = /fetch|network|load failed/i.test(msg);
      if (!networkDown) {
        toast.error("Booking could not be placed", { description: msg || "Please check your dates and try again." });
      } else {
        // Offline/demo fallback — same rules, stored locally for the dashboard demo
        const local: BookingRec = {
          id: `bk-${Date.now().toString(36)}`, propertyId: property.id, customerId: user.id, managerId: property.managerId,
          checkIn: values.checkIn, checkOut: values.checkOut, guests: values.guests, purpose: values.purpose,
          contactNumber: values.contactNumber, specialRequirements: values.specialRequirements,
          pricePerNight: property.pricePerNight, nights: validNights, total,
          propertyName: property.name, featuresSnapshot: property.features,
          status: "pending", paymentStatus: "unpaid", createdAt: new Date().toISOString(),
        };
        try {
          const mine = JSON.parse(localStorage.getItem("nh-my-bookings") || "[]") as BookingRec[];
          localStorage.setItem("nh-my-bookings", JSON.stringify([local, ...mine]));
        } catch { /* ignore */ }
        setCreated(local);
        toast.success("Request submitted (demo mode)", { description: `${property.name} · ${formatBDT(total)} total · manager confirmation pending.` });
      }
    } finally { setSubmitting(false); }
  };

  if (created) {
    return (
      <div className="rounded-[28px] bg-white p-6 text-center shadow-lift ring-1 ring-black/5" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-7 w-7" /></span>
        <h3 className="mt-3 text-xl font-bold text-ink">Quotation ready</h3>
        <p className="mt-1 text-sm text-neutral-500">Booking <strong className="text-ink">{created.id}</strong> is <strong className="capitalize text-wood">pending</strong> manager confirmation.</p>
        <dl className="mt-4 space-y-1.5 rounded-[18px] bg-mist p-4 text-left text-sm">
          <div className="flex justify-between"><dt className="text-neutral-500">Total ({created.nights} night(s))</dt><dd className="font-bold text-ink">{formatBDT(created.total)}</dd></div>
          <div className="flex justify-between"><dt className="text-neutral-500">Payment</dt><dd className="font-semibold text-ink">After your stay completes</dd></div>
        </dl>
        <div className="mt-5 grid gap-2">
          <Button asChild variant="wood"><Link href="/dashboard/customer/bookings">Track my booking</Link></Button>
          <Button asChild variant="outline"><Link href="/properties">Keep exploring</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-[28px] bg-white p-6 shadow-lift ring-1 ring-black/5" aria-label={`Book ${property.name}`} noValidate>
      <div className="flex items-baseline justify-between">
        <p><span className="text-[26px] font-bold tracking-tight text-ink">{formatBDT(property.pricePerNight)}</span> <span className="text-sm text-neutral-500">/ night</span></p>
        <span className="rounded-full bg-skyframe/50 px-3 py-1 text-[11px] font-bold text-ink">Fixed price</span>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500"><Clock3 className="h-3.5 w-3.5 text-wood" /> Minimum {property.minNights} night(s) · up to {property.maxGuests} guests · payment after stay</p>

      <div className="mt-5">
        <p className="field-label flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-wood" /> Pick your dates</p>
        <CalendarFlip compact photos={property.images} value={{ checkIn: checkIn || null, checkOut: checkOut || null }} onChange={syncCalendar} minNights={property.minNights} blockedDates={property.blockedDates ?? []} />
        <p className="mt-1 text-center text-xs text-neutral-400">Or type the dates below.</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="bk-checkin" className="field-label flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-wood" /> Check-in</label>
          <input id="bk-checkin" type="date" min={todayISO()} className="field" {...register("checkIn")} aria-invalid={!!errors.checkIn} />
          {errors.checkIn && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.checkIn.message}</p>}
        </div>
        <div>
          <label htmlFor="bk-checkout" className="field-label">Check-out</label>
          <input id="bk-checkout" type="date" min={checkIn || todayISO()} className="field" {...register("checkOut")} aria-invalid={!!errors.checkOut} />
          {errors.checkOut && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.checkOut.message}</p>}
        </div>
      </div>

      <div className="mt-4">
        <span className="field-label flex items-center gap-1.5"><Users className="h-4 w-4 text-wood" /> Guests</span>
        <div className="flex items-center justify-between rounded-full border border-neutral-300 px-2 py-1.5">
          <button type="button" aria-label="Remove a guest" onClick={() => setValue("guests", Math.max(1, guests - 1), { shouldValidate: true })} className="grid h-9 w-9 place-items-center rounded-full bg-mist transition hover:bg-skyframe disabled:opacity-40" disabled={guests <= 1}><Minus className="h-4 w-4" /></button>
          <span className="text-sm font-bold text-ink" aria-live="polite">{guests} guest(s)</span>
          <button type="button" aria-label="Add a guest" onClick={() => setValue("guests", Math.min(property.maxGuests, guests + 1), { shouldValidate: true })} className="grid h-9 w-9 place-items-center rounded-full bg-mist transition hover:bg-skyframe disabled:opacity-40" disabled={guests >= property.maxGuests}><Plus className="h-4 w-4" /></button>
        </div>
        <input type="hidden" {...register("guests", { valueAsNumber: true })} />
        {errors.guests && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.guests.message}</p>}
      </div>

      <div className="mt-4">
        <label htmlFor="bk-purpose" className="field-label">Purpose of stay</label>
        <select id="bk-purpose" className="field" {...register("purpose")}>
          <option value="family holiday">Family holiday</option>
          <option value="corporate retreat">Corporate retreat</option>
          <option value="celebration">Celebration</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="mt-4">
        <label htmlFor="bk-contact" className="field-label">Contact number</label>
        <input id="bk-contact" type="tel" placeholder="+880 1XXX-XXXXXX" className="field" {...register("contactNumber")} />
        {errors.contactNumber && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.contactNumber.message}</p>}
      </div>

      <div className="mt-4">
        <label htmlFor="bk-req" className="field-label">Special requirements <span className="font-normal text-neutral-400">(optional)</span></label>
        <textarea id="bk-req" rows={3} placeholder="Early check-in, airport pickup, celebration setup…" className="field field-textarea resize-none" {...register("specialRequirements")} />
        {errors.specialRequirements && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.specialRequirements.message}</p>}
      </div>

      <dl className="mt-5 space-y-1.5 border-t border-dashed border-neutral-200 pt-4 text-sm" aria-live="polite">
        <div className="flex justify-between text-neutral-600"><dt>{formatBDT(property.pricePerNight)} × {validNights || "—"} night(s)</dt><dd className="font-semibold text-ink">{validNights ? formatBDT(total) : "—"}</dd></div>
        <div className="flex justify-between text-[13px] text-neutral-400"><dt>Service / advance</dt><dd>Free · ৳0</dd></div>
        <div className="flex justify-between border-t border-neutral-100 pt-2 text-base font-bold text-ink"><dt>Total preview</dt><dd>{validNights ? formatBDT(total) : "Select dates"}</dd></div>
        <p className="text-[11px] text-neutral-400">The server re-calculates the final total when you submit. Payment is due only after your stay is completed.</p>
      </dl>

      <Button type="submit" variant="wood" size="lg" className="mt-5 w-full" disabled={submitting}>
        {submitting ? "Sending request…" : "Book This Property"}
      </Button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-neutral-400"><ShieldCheck className="h-3.5 w-3.5 text-wood" /> No advance payment · cancel free while pending</p>
    </form>
  );
}
