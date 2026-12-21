"use client";
import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { WishlistHeart } from "./PropertyCard";
import { cn } from "@/lib/utils";

export default function PropertyGallery({ images, name, propertyId }: { images: string[]; name: string; propertyId: string }) {
  const [idx, setIdx] = useState(0);
  const go = (d: number) => setIdx((i) => (i + d + images.length) % images.length);
  return (
    <div>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-[28px] bg-mist shadow-soft">
        <Image src={images[idx]} alt={`${name} — gallery photo ${idx + 1} of ${images.length}`} fill priority sizes="(max-width:1024px) 100vw, 66vw" className="object-cover transition duration-500" />
        <WishlistHeart propertyId={propertyId} className="absolute right-4 top-4" />
        <span className="absolute bottom-4 left-4 rounded-full bg-ink/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">{idx + 1} / {images.length}</span>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-soft transition hover:bg-ink hover:text-white"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-soft transition hover:bg-ink hover:text-white"><ChevronRight className="h-5 w-5" /></button>
          </>
        )}
      </div>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Photo thumbnails">
        {images.map((src, i) => (
          <button key={i} type="button" role="tab" aria-selected={idx === i} aria-label={`Show photo ${i + 1}`} onClick={() => setIdx(i)} className={cn("relative h-20 w-28 shrink-0 overflow-hidden rounded-[16px] ring-2 transition", idx === i ? "ring-wood" : "ring-transparent opacity-70 hover:opacity-100")}>
            <Image src={src} alt="" fill sizes="112px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
