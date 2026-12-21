"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle, ArrowLeft, RotateCcw } from "lucide-react";
import { seedBookings } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/ui";

function CancelledInner() {
  const params = useSearchParams();
  const bookingId = params.get("bookingId") || "";
  const booking = seedBookings.find((b) => b.id === bookingId);
  return (
    <div className="mx-auto max-w-xl pt-4">
      <Panel title="Payment cancelled" sub="Test mode — nothing was charged">
        <div className="py-6 text-center" role="status">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-50 text-red-600"><XCircle className="h-8 w-8" /></span>
          <h2 className="mt-4 text-2xl font-bold text-ink">Checkout cancelled — no worries</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">
            {booking ? <>Your stay at <strong className="text-ink">{booking.propertyName}</strong> stays <strong className="text-ink">completed and unpaid</strong>. You can retry payment whenever you’re ready — the amount never changes.</> : "Your booking stays completed and unpaid. Retry any time from the booking page."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {bookingId && <Button asChild variant="wood"><Link href={`/dashboard/customer/bookings/${bookingId}`}><RotateCcw className="h-4 w-4" /> Retry payment</Link></Button>}
            <Button asChild variant="outline"><Link href="/dashboard/customer/bookings"><ArrowLeft className="h-4 w-4" /> My bookings</Link></Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

export default function PaymentCancelledPage() {
  return <Suspense fallback={<p className="py-16 text-center text-sm font-semibold text-neutral-500">Loading…</p>}><CancelledInner /></Suspense>;
}
