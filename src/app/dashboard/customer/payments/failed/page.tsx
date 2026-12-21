"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import { seedBookings } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/ui";

function FailedInner() {
  const params = useSearchParams();
  const bookingId = params.get("bookingId") || "";
  const booking = seedBookings.find((b) => b.id === bookingId);
  return (
    <div className="mx-auto max-w-xl pt-4">
      <Panel title="Payment failed" sub="Test mode — no real money moved">
        <div className="py-6 text-center" role="status">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-50 text-amber-600"><AlertTriangle className="h-8 w-8" /></span>
          <h2 className="mt-4 text-2xl font-bold text-ink">That payment didn’t go through</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">
            {booking ? <>Your stay at <strong className="text-ink">{booking.propertyName}</strong> is still <strong className="text-ink">completed and unpaid</strong>. The failed attempt was recorded — retry with another test card any time.</> : "Your booking is still completed and unpaid. The failed attempt was recorded — retry any time."}
          </p>
          <p className="mt-3 text-[12px] text-neutral-400">Stripe test cards: 4242 4242 4242 4242 · any future date · any CVC.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {bookingId && <Button asChild variant="wood"><Link href={`/dashboard/customer/bookings/${bookingId}`}><RotateCcw className="h-4 w-4" /> Try again</Link></Button>}
            <Button asChild variant="outline"><Link href="/dashboard/customer/bookings"><ArrowLeft className="h-4 w-4" /> My bookings</Link></Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

export default function PaymentFailedPage() {
  return <Suspense fallback={<p className="py-16 text-center text-sm font-semibold text-neutral-500">Loading…</p>}><FailedInner /></Suspense>;
}
