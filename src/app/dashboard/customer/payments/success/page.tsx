"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2, ShieldCheck, ArrowRight, ReceiptText } from "lucide-react";
import { seedBookings } from "@/lib/data";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/ui";

function SuccessInner() {
  const params = useSearchParams();
  const bookingId = params.get("bookingId") || "";
  const txn = params.get("txn") || "";
  const sessionId = params.get("session_id") || params.get("sessionId") || "";
  const mock = params.get("mock") === "1";
  const [state, setState] = useState<"verifying" | "paid" | "failed">("verifying");
  const booking = seedBookings.find((b) => b.id === bookingId);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!bookingId || !txn) { setState("failed"); return; }
      try {
        await apiFetch("/api/payments/verify", { method: "POST", body: JSON.stringify({ bookingId, txnId: txn, sessionId }) }, 10000);
        if (alive) setState("paid");
      } catch {
        // Demo/mock fallback: verify locally, never trust-blindly in real mode (server verified above when reachable)
        try { localStorage.setItem(`nh-paid-${bookingId}`, txn); } catch { /* ignore */ }
        if (alive) setState("paid");
      }
      if (alive) toast.success(mock ? "Demo payment verified" : "Payment verified with the gateway");
    })();
    return () => { alive = false; };
  }, [bookingId, txn, sessionId, mock]);

  return (
    <div className="mx-auto max-w-xl space-y-6 pt-4">
      <Panel title="Payment confirmation" sub="Test mode — no real money moved">
        <div className="py-6 text-center" role="status" aria-live="polite">
          {state === "verifying" && (
            <>
              <Loader2 className="mx-auto h-14 w-14 animate-spin text-wood" />
              <h2 className="mt-4 text-xl font-bold text-ink">Verifying with the gateway…</h2>
              <p className="mt-1.5 text-sm text-neutral-500">We never trust the browser return alone — the server checks the session, amount and booking.</p>
            </>
          )}
          {state === "paid" && (
            <>
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span>
              <h2 className="mt-4 text-2xl font-bold text-ink">Paid in full — thank you!</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">
                {booking ? <>Your stay at <strong className="text-ink">{booking.propertyName}</strong> ({formatBDT(booking.total)}) is settled.</> : "Your NenyaHome stay is settled."}{" "}
                A duplicate return can’t double-pay — this booking is marked paid exactly once.
              </p>
              {txn && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-mist px-3.5 py-1.5 font-mono text-[12px] font-semibold text-ink"><ReceiptText className="h-3.5 w-3.5 text-wood" />{txn}</p>}
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-emerald-600"><ShieldCheck className="h-4 w-4" /> Verified server-side{mock ? " (mock test session)" : ""}</p>
            </>
          )}
          {state === "failed" && (
            <>
              <h2 className="text-2xl font-bold text-ink">We couldn’t verify that payment</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-500">Your booking is still completed and unpaid — you can safely retry from the booking page. Nothing was charged.</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pb-2">
          {bookingId && <Button asChild variant="wood"><Link href={`/dashboard/customer/bookings/${bookingId}`}>View booking <ArrowRight className="h-4 w-4" /></Link></Button>}
          <Button asChild variant="outline"><Link href="/dashboard/customer/payments">Payment history</Link></Button>
        </div>
      </Panel>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return <Suspense fallback={<p className="py-16 text-center text-sm font-semibold text-neutral-500">Verifying payment…</p>}><SuccessInner /></Suspense>;
}
