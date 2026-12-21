import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-mist px-4 py-24 text-center">
      <p className="text-[clamp(4rem,14vw,9rem)] font-bold leading-[0.9] tracking-[-0.05em] text-ink">404</p>
      <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-ink"><Compass className="h-6 w-6 text-wood" /> This page has moved house</h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-neutral-500">
        The page you’re looking for doesn’t exist — but 274+ verified NenyaHomes are waiting on the shelf.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg"><Link href="/"><ArrowLeft /> Back to Home</Link></Button>
        <Button asChild variant="outline" size="lg"><Link href="/properties">Explore Properties</Link></Button>
      </div>
    </main>
  );
}
