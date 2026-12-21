"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BedDouble, Bath, Star, MapPin, Heart, ArrowUpRight, Users, Moon } from "lucide-react";
import type { PropertyRec } from "@/lib/data";
import { formatBDT } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function WishlistHeart({ propertyId, className }: { propertyId: string; className?: string }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("nh-wishlist") || "[]") as string[];
      setActive(ids.includes(propertyId));
    } catch { /* ignore */ }
  }, [propertyId]);
  const toggle = () => {
    try {
      const ids = JSON.parse(localStorage.getItem("nh-wishlist") || "[]") as string[];
      const next = ids.includes(propertyId) ? ids.filter((x) => x !== propertyId) : [...ids, propertyId];
      localStorage.setItem("nh-wishlist", JSON.stringify(next));
      setActive(next.includes(propertyId));
    } catch { /* ignore */ }
  };
  return (
    <button
      type="button" onClick={toggle} aria-pressed={active}
      aria-label={active ? "Remove from wishlist" : "Save to wishlist"}
      className={cn("grid h-10 w-10 place-items-center rounded-full bg-white/95 text-ink shadow-soft transition hover:scale-110", className)}
    >
      <Heart className={cn("h-[18px] w-[18px]", active && "fill-red-500 text-red-500")} />
    </button>
  );
}

export default function PropertyCard({ property }: { property: PropertyRec }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-soft ring-1 ring-black/5 transition duration-500 hover:-translate-y-1.5 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        <Link href={`/properties/${property.id}`} aria-label={`View ${property.name}`}>
          <Image
            src={property.images[0]} alt={`${property.name} — ${property.location}`}
            fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-700 group-hover:scale-[1.06]"
          />
        </Link>
        <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
          {property.category || "Home"}
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-[13px] font-bold text-ink shadow-soft">
          {formatBDT(property.pricePerNight)}<span className="font-medium text-neutral-500"> /night</span>
        </span>
        <WishlistHeart propertyId={property.id} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1 text-[12px] font-semibold uppercase tracking-wide text-wood">
            <MapPin className="h-3.5 w-3.5" /> {property.location}
          </p>
          {property.avgRating ? (
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {property.avgRating}
              <span className="font-normal text-neutral-400">({property.reviewCount})</span>
            </span>
          ) : null}
        </div>
        <Link href={`/properties/${property.id}`} className="text-[19px] font-bold leading-snug tracking-[-0.02em] text-ink hover:text-wood">
          {property.name}
        </Link>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-neutral-600">{property.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-neutral-100 pt-4 text-[13px] text-neutral-600">
          <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-wood" /> up to {property.maxGuests}</span>
          <span className="inline-flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-wood" /> {property.bedrooms} bed</span>
          <span className="inline-flex items-center gap-1.5"><Bath className="h-4 w-4 text-wood" /> {property.bathrooms} bath</span>
          <span className="inline-flex items-center gap-1.5"><Moon className="h-4 w-4 text-wood" /> min {property.minNights}n</span>
        </div>
        <Link
          href={`/properties/${property.id}`}
          className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-wood"
          aria-label={`View details of ${property.name}`}
        >
          View Details <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}
