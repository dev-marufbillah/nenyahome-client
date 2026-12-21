"use client";
import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowLeft, MapPin, Users, CalendarDays, BadgeCheck, Check, Star, Flag, Printer, Banknote, KeyRound, ScrollText, Info, Phone,
} from "lucide-react";
import { properties as seedProperties, reviews as seedReviews, users as seedUsers, type BookingRec, type ReviewRec } from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatBDT, formatDate } from "@/lib/utils";
import { useMyBookings, PayNowButton } from "@/components/dashboard/views-customer";
import { EmptyState, PageTitle, Panel, StatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = ["pending", "confirmed", "preparation", "in_progress", "completed"] as const;
const STEP_LABELS: Record<string, string> = {
  pending: "Request sent", confirmed: "Confirmed", preparation: "Preparation", in_progress: "In Progress — checked in", completed: "Completed — checked out",
};

export default function BookingDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [all, setAll] = useMyBookings();
  const booking = all.find((b) => b.id === params.id);
  const property = booking ? seedProperties.find((p) => p.id === booking.propertyId) : undefined;
  const manager = booking ? seedUsers.find((u) => u.id === booking.managerId) : undefined;
  const existingReview = useMemo(() => seedReviews.find((r) => r.bookingId === params.id), [params.id]);
  const [localReview, setLocalReview] = useState<ReviewRec | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reportText, setReportText] = useState("");
  const [reported, setReported] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);

  if (!booking) {
    return (
      <div className="space-y-6">
        <PageTitle title="Booking not found" />
        <EmptyState title="We couldn’t find that booking" text="It may belong to another account, or the demo data hasn’t loaded it yet." action={<Button asChild variant="wood"><Link href="/dashboard/customer/bookings"><ArrowLeft className="h-4 w-4" /> Back to my bookings</Link></Button>} />
      </div>
    );
  }

  const review = localReview || existingReview;
  const stepIdx = STEPS.indexOf(booking.status as (typeof STEPS)[number]);
  const terminalBad = booking.status === "rejected" || booking.status === "cancelled";
  const awaitingPay = booking.status === "completed" && booking.paymentStatus !== "paid";

  const submitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) { toast.error("Please add a short comment with your stars."); return; }
    setReviewBusy(true);
    const rec: ReviewRec = {
      id: `rv-${Date.now().toString(36)}`, bookingId: booking.id, propertyId: booking.propertyId,
      customerId: user?.id || booking.customerId, customerName: user?.name || "Guest",
      rating, comment: comment.trim(), createdAt: new Date().toISOString(),
    };
    try { await apiFetch(`/api/bookings/${booking.id}/review`, { method: "POST", body: JSON.stringify({ rating, comment: comment.trim() }) }, 5000); } catch { /* demo fallback below */ }
    setLocalReview(rec);
    setReviewBusy(false);
    toast.success("Thank you! Your review is live on the property page.");
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (reportText.trim().length < 5) { toast.error("Please describe the issue briefly."); return; }
    try { await apiFetch(`/api/bookings/${booking.id}/report`, { method: "POST", body: JSON.stringify({ description: reportText.trim() }) }, 5000); } catch { /* demo */ }
    setReported(true);
    toast.success("Issue reported", { description: "NenyaHome admin can now see it in the admin dashboard." });
  };

  void setAll;
  return (
    <div className="space-y-6">
      <Link href="/dashboard/customer/bookings" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-ink shadow-soft transition hover:bg-skyframe">
        <ArrowLeft className="h-4 w-4" /> My bookings
      </Link>
      <PageTitle title={booking.propertyName} sub={`${booking.id} · booked ${formatDate(booking.createdAt)} · purpose: ${booking.purpose}`} />

      {/* Timeline */}
      <Panel title="Stay timeline" sub={terminalBad ? `This booking ended as ${booking.status}.` : "Server-enforced stages — the manager advances each step."}>
        {terminalBad ? (
          <p className={cn("rounded-[18px] px-4 py-3 text-sm font-bold", booking.status === "rejected" ? "bg-red-50 text-red-700" : "bg-mist text-neutral-600")}>
            {booking.status === "rejected" ? "The manager rejected this request. No payment was ever taken — browse similar homes any time." : "This booking was cancelled. No payment was ever taken."}
          </p>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-5" aria-label="Booking progress">
            {STEPS.map((s, i) => {
              const done = i < stepIdx, current = i === stepIdx;
              return (
                <li key={s} className="relative">
                  <span className={cn("flex items-center gap-2.5 rounded-[18px] px-3.5 py-3 text-[13px] font-bold", current ? "bg-ink text-white shadow-soft" : done ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-mist text-neutral-400")} aria-current={current ? "step" : undefined}>
                    <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px]", current ? "bg-wood text-white" : done ? "bg-emerald-500 text-white" : "bg-white text-neutral-400")}>
                      {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className="leading-tight">{STEP_LABELS[s]}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {property && (
            <Panel title="Your property" sub={property.location}>
              <div className="flex flex-wrap gap-5">
                <span className="relative h-40 w-full overflow-hidden rounded-[22px] sm:w-64">
                  <Image src={property.images[0]} alt={property.name} fill sizes="256px" className="object-cover" />
                </span>
                <div className="min-w-[220px] flex-1">
                  <h3 className="text-xl font-bold text-ink">{property.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500"><MapPin className="h-4 w-4 text-wood" /> {property.location} · by {property.businessName}</p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-600">{property.description}</p>
                  <Link href={`/properties/${property.id}`} className="mt-3 inline-block text-sm font-bold text-wood hover:text-ink">View full property &amp; virtual tour →</Link>
                </div>
              </div>
              <h4 className="mt-6 text-[13px] font-bold uppercase tracking-widest text-wood">Included in your stay (snapshot at booking)</h4>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {booking.featuresSnapshot.map((f) => (
                  <li key={f.name} className="flex gap-2.5 rounded-[16px] bg-mist px-4 py-3 text-sm">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-wood" />
                    <span><strong className="text-ink">{f.name}</strong><span className="block text-[12px] text-neutral-500">{f.description} · {f.category}</span></span>
                  </li>
                ))}
              </ul>
              {property.houseRules && (
                <p className="mt-4 flex gap-2 text-sm text-neutral-600"><ScrollText className="mt-0.5 h-4 w-4 shrink-0 text-wood" /><span><strong className="text-ink">House rules:</strong> {property.houseRules}</span></p>
              )}
            </Panel>
          )}

          <Panel title="Review your stay" sub="One review per booking, only after completion">
            {review ? (
              <figure className="rounded-[20px] bg-mist p-5">
                <span className="flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= review.rating ? "h-5 w-5 fill-amber-400 text-amber-400" : "h-5 w-5 text-neutral-300"} aria-hidden />)}
                </span>
                <blockquote className="mt-2 text-[15px] text-ink">“{review.comment}”</blockquote>
                <figcaption className="mt-2 text-xs font-semibold text-neutral-500">{review.customerName} · {formatDate(review.createdAt)} · verified completed stay</figcaption>
              </figure>
            ) : booking.status === "completed" ? (
              <form onSubmit={submitReview} className="space-y-4">
                <div>
                  <span className="field-label" id="rating-label">Your rating</span>
                  <span className="flex gap-1" role="radiogroup" aria-labelledby="rating-label">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded-full p-1 transition hover:scale-110">
                        <Star className={cn("h-8 w-8", n <= rating ? "fill-amber-400 text-amber-400" : "text-neutral-300")} />
                      </button>
                    ))}
                  </span>
                </div>
                <div>
                  <label htmlFor="rv-comment" className="field-label">Your review</label>
                  <textarea id="rv-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} className="field field-textarea resize-none" placeholder="How was the home, the manager, the welcome?" />
                </div>
                <Button type="submit" variant="wood" disabled={reviewBusy}>{reviewBusy ? "Posting…" : "Post review"}</Button>
              </form>
            ) : (
              <p className="flex items-center gap-2 text-sm text-neutral-500"><Info className="h-4 w-4 text-wood" /> Reviews unlock after the manager marks your stay Completed.</p>
            )}
          </Panel>

          <Panel title="Report an issue" sub="Admin sees reported issues in the admin dashboard">
            {reported ? (
              <p className="flex items-center gap-2 rounded-[16px] bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700"><Flag className="h-4 w-4" /> Reported — thank you. NenyaHome support will follow up.</p>
            ) : (
              <form onSubmit={submitReport} className="flex flex-wrap gap-3">
                <label htmlFor="report-text" className="sr-only">Describe the issue</label>
                <input id="report-text" value={reportText} onChange={(e) => setReportText(e.target.value)} placeholder="e.g. Hot water issue on day 1, manager informed…" className="field min-w-[220px] flex-1" />
                <Button type="submit" variant="outline"><Flag className="h-4 w-4" /> Report issue</Button>
              </form>
            )}
          </Panel>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Panel title="Booking summary" sub={booking.id}>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-neutral-500"><CalendarDays className="h-4 w-4 text-wood" /> Check-in</dt><dd className="font-bold text-ink">{formatDate(booking.checkIn)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-neutral-500">Check-out</dt><dd className="font-bold text-ink">{formatDate(booking.checkOut)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-neutral-500"><Users className="h-4 w-4 text-wood" /> Guests</dt><dd className="font-bold text-ink">{booking.guests} · {booking.purpose}</dd></div>
              <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-neutral-500"><Phone className="h-4 w-4 text-wood" /> Contact</dt><dd className="font-semibold text-ink">{booking.contactNumber}</dd></div>
              <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-neutral-500"><KeyRound className="h-4 w-4 text-wood" /> Manager</dt><dd className="font-semibold text-ink">{manager?.name || "NenyaHome partner"}</dd></div>
              {booking.specialRequirements && <div className="rounded-[14px] bg-mist px-3.5 py-2.5 text-[13px] text-neutral-600"><span className="font-bold text-ink">Special requirements:</span> {booking.specialRequirements}</div>}
            </dl>
            <dl className="mt-5 space-y-2 border-t border-dashed border-neutral-200 pt-4 text-sm">
              <div className="flex justify-between text-neutral-600"><dt>{formatBDT(booking.pricePerNight)} × {booking.nights} night(s)</dt><dd className="font-semibold text-ink">{formatBDT(booking.total)}</dd></div>
              <div className="flex justify-between text-base font-bold text-ink"><dt>Total</dt><dd>{formatBDT(booking.total)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Payment" sub="Full amount, only after completion">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-neutral-500">Payment status</span>
              <StatusBadge status={awaitingPay ? "awaiting" : booking.paymentStatus} />
            </div>
            {awaitingPay && (
              <div className="mt-4">
                <PayNowButton booking={booking} className="w-full justify-center" />
                <p className="mt-2 text-center text-[11px] text-neutral-400">Test mode — no real money. 120 BDT = 1 USD at Stripe test checkout.</p>
              </div>
            )}
            {booking.paymentStatus === "paid" && (
              <p className="mt-4 flex items-center gap-2 rounded-[16px] bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700"><Banknote className="h-4 w-4" /> Paid in full · thank you!</p>
            )}
            {!awaitingPay && booking.paymentStatus !== "paid" && (
              <p className="mt-3 text-[13px] leading-relaxed text-neutral-500">Pay Now unlocks the moment your stay is marked Completed.</p>
            )}
            <Button variant="outline" className="mt-5 w-full" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / save PDF summary</Button>
            <p className="mt-2 text-center text-[11px] text-neutral-400 print:hidden">Available after confirmation — use your browser’s “Save as PDF”.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
