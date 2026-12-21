import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Unauthorized" };

export default function UnauthorizedPage() {
  return (
    <main className="flex flex-col items-center justify-center bg-mist px-4 pb-28 pt-40 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-soft"><ShieldAlert className="h-7 w-7 text-wood" /></span>
      <h1 className="mt-6 text-3xl font-bold tracking-[-0.03em] text-ink">That door needs a key</h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-neutral-500">
        Your current account doesn’t have permission for this area. Dashboards are role-protected:
        customers, property managers and admin each see only what’s theirs.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg"><Link href="/"><ArrowLeft /> Back to Home</Link></Button>
        <Button asChild variant="outline" size="lg"><Link href="/login"><LogIn /> Login with another account</Link></Button>
      </div>
    </main>
  );
}
