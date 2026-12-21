"use client";
import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[NenyaHome client error]", error.message); }, [error]);
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-mist px-4 py-24 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-soft"><CloudOff className="h-7 w-7 text-wood" /></span>
      <h1 className="mt-6 text-3xl font-bold tracking-[-0.03em] text-ink">Something interrupted your stay</h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-neutral-500">
        We hit a small snag loading this page. Your bookings and account are safe — please try again, or head back home.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}><RotateCcw /> Try again</Button>
        <Button asChild variant="outline" size="lg"><Link href="/"><ArrowLeft /> Back to Home</Link></Button>
      </div>
    </main>
  );
}
