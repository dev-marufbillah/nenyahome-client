import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, MapPin, Star, Users, BedDouble, Bath, Ruler, Moon, ShieldCheck, Building2, ScrollText, Info, BadgeCheck, Sparkles } from "lucide-react";
import { getPropertyLocal, serverFetch } from "@/lib/api";
import { reviews as seedReviews, type PropertyRec, type ReviewRec, type TourStage } from "@/lib/data";
import { formatBDT } from "@/lib/utils";
import PropertyGallery from "@/components/PropertyGallery";
import BookingForm from "@/components/BookingForm";
import VirtualTour from "@/components/VirtualTour";
import { Reveal } from "@/components/Reveal";

export const dynamic = "force-dynamic";

function buildTourStages(p: PropertyRec): TourStage[] {
  const featImg = (cat: string, fallback: string) => p.features.find((f) => f.category === cat && f.image)?.image || fallback;
  const nearby = p.features.find((f) => f.category === "Nearby");
  return [
    { key: "exterior", label: "Exterior", title: `Arrive at ${p.name}`, text: `${p.location} · ${p.sizeSqft.toLocaleString()} sqft of calm.`, image: p.images[0], marker: { x: 50, y: 55 }, focus: "the front facade and entrance" },
    { key: "living", label: "Living", title: "Living space", text: p.features.find((f) => f.category === "Interior")?.description || "A generous living room made for gathering.", image: featImg("Interior", p.images[1] || p.images[0]), marker: { x: 45, y: 60 }, focus: "the sofa and windows" },
    { key: "kitchen", label: "Kitchen", title: "Kitchen & dining", text: p.features.find((f) => /kitchen/i.test(f.name))?.description || "A fully equipped kitchen for long dinners.", image: p.features.find((f) => /kitchen/i.test(f.name))?.image || p.images[1] || p.images[0], marker: { x: 55, y: 55 }, focus: "the kitchen and dining table" },
    { key: "bedroom", label: "Bedroom", title: `${p.bedrooms} quiet bedroom(s)`, text: "Crisp linen and blackout curtains in every room.", image: p.images[2] || p.images[0], marker: { x: 50, y: 55 }, focus: "the made beds" },
    { key: "bathroom", label: "Bathroom", title: `${p.bathrooms} bathroom(s)`, text: "Spa-like showers and warm towels waiting.", image: p.images[3] || p.images[1] || p.images[0], marker: { x: 50, y: 50 }, focus: "the shower and vanity" },
    { key: "balcony", label: "Balcony", title: "Outdoor space", text: p.features.find((f) => f.category === "Exterior")?.description || "Fresh air, morning tea, sunset views.", image: featImg("Exterior", p.images[p.images.length - 1]), marker: { x: 55, y: 45 }, focus: "the terrace and view" },
    { key: "nearby", label: "Nearby", title: "The neighbourhood", text: nearby?.description || `Everything around ${p.location}, verified by ${p.businessName}.`, image: nearby?.image || p.images[p.images.length - 1], marker: { x: 45, y: 55 }, focus: "the surroundings" },
  ];
}

export default async function PropertyDetailPage({ params }: { params: { id: string } }) {
  const local = getPropertyLocal(params.id);
  type WithReviews = PropertyRec & { reviews?: ReviewRec[] };
  const fromApi = await serverFetch<WithReviews | null>(`/api/properties/${params.id}`, null);
  const property = (fromApi?.id ? fromApi : local) as WithReviews | undefined;
  if (!property) notFound();
  const propertyReviews = property.reviews?.length ? property.reviews : seedReviews.filter((r) => r.propertyId === property.id);
  const rates = propertyReviews.map((r) => r.rating);
  const avg = rates.length ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10 : 0;
  const featureGroups = (["Interior", "Exterior", "Amenity", "Nearby"] as const)
    .map((cat) => ({ cat, items: property.features.filter((f) => f.category === cat) }))
    .filter((g) => g.items.length);
  const facts = [
    { icon: Users, label: "Max guests", value: `${property.maxGuests}` },
    { icon: BedDouble, label: "Bedrooms", value: `${property.bedrooms}` },
    { icon: Bath, label: "Bathrooms", value: `${property.bathrooms}` },
    { icon: Ruler, label: "Size", value: `${property.sizeSqft.toLocaleString()} sqft` },
    { icon: Moon, label: "Min. nights", value: `${property.minNights}` },
  ];

  return (
    <div className="bg-white pb-4 pt-28 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-10">
        <Link href="/properties" className="inline-flex items-center gap-2 rounded-full bg-mist px-4 py-2 text-[13px] font-bold text-ink transition hover:bg-skyframe">
          <ArrowLeft className="h-4 w-4" /> All properties
        </Link>

        <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-wood"><MapPin className="h-4 w-4" /> {property.location} · {property.category}</p>
            <h1 className="mt-1.5 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">{property.name}</h1>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-500">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck className="h-4 w-4 text-wood" /> by {property.businessName}</span>
              {avg > 0 && <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {avg} · {propertyReviews.length} review(s)</span>}
              <span>{formatBDT(property.pricePerNight)} per night · fixed</span>
            </p>
          </div>
        </header>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PropertyGallery images={property.images} name={property.name} propertyId={property.id} />

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {facts.map((f) => (
                <div key={f.label} className="rounded-[18px] bg-mist p-4 text-center">
                  <f.icon className="mx-auto h-5 w-5 text-wood" />
                  <dd className="mt-1.5 text-lg font-bold text-ink">{f.value}</dd>
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{f.label}</dt>
                </div>
              ))}
            </dl>

            <Reveal>
              <h2 className="mt-10 flex items-center gap-2 text-2xl font-bold tracking-tight text-ink"><Sparkles className="h-6 w-6 text-wood" /> About this home</h2>
              <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-neutral-600">{property.description}</p>
            </Reveal>

            {featureGroups.map((g) => (
              <section key={g.cat} aria-label={`${g.cat} features`} className="mt-10">
                <h3 className="text-[13px] font-bold uppercase tracking-[0.22em] text-wood">{g.cat} features</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {g.items.map((f) => (
                    <article key={f.name} className="group flex gap-4 rounded-[22px] bg-mist p-4 transition hover:bg-skyframe/30">
                      {f.image ? (
                        <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[16px]">
                          <Image src={f.image} alt={f.name} fill sizes="96px" className="object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                        </span>
                      ) : (
                        <span className="grid h-20 w-24 shrink-0 place-items-center rounded-[16px] bg-white text-wood"><BadgeCheck className="h-7 w-7" /></span>
                      )}
                      <span>
                        <h4 className="text-[15px] font-bold text-ink">{f.name}</h4>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-neutral-600">{f.description}</p>
                        <span className="mt-1.5 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-wood">{f.category}</span>
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            ))}

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <section className="rounded-[24px] bg-mist p-6" aria-label="House rules">
                <h3 className="flex items-center gap-2 text-lg font-bold text-ink"><ScrollText className="h-5 w-5 text-wood" /> House rules</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-600">{property.houseRules}</p>
              </section>
              <section className="rounded-[24px] bg-mist p-6" aria-label="Additional information">
                <h3 className="flex items-center gap-2 text-lg font-bold text-ink"><Info className="h-5 w-5 text-wood" /> Good to know</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-600">{property.additionalInfo}</p>
              </section>
            </div>

            <section className="mt-6 flex flex-wrap items-center gap-4 rounded-[24px] bg-ink p-6 text-white" aria-label="Business information">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10"><Building2 className="h-7 w-7 text-skyframe" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-widest text-skyframe">Verified partner business</p>
                <p className="text-xl font-bold">{property.businessName}</p>
                <p className="text-sm text-white/70">{property.location} · Managed &amp; verified by NenyaHome admin</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-wood px-4 py-2 text-[12px] font-bold"><BadgeCheck className="h-4 w-4" /> Verified</span>
            </section>
          </div>

          <aside id="book" className="scroll-mt-36 lg:col-span-4 lg:sticky lg:top-32" aria-label="Booking panel">
            <BookingForm property={property} />
          </aside>
        </div>
      </div>

      <div className="mt-16">
        <VirtualTour stages={buildTourStages(property)} compact heading={`Walk through ${property.name}`} />
      </div>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-10" aria-label="Guest reviews">
        <h2 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-ink">
          <Star className="h-7 w-7 fill-amber-400 text-amber-400" /> Guest reviews {avg > 0 && <span className="text-lg font-semibold text-neutral-400">· {avg} average</span>}
        </h2>
        {propertyReviews.length === 0 ? (
          <p className="mt-6 rounded-[24px] bg-mist p-8 text-center text-sm text-neutral-500">No reviews yet — every completed stay earns exactly one honest review. Yours could be the first.</p>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {propertyReviews.map((r) => (
              <figure key={r.id} className="rounded-[24px] bg-mist p-6">
                <span className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= r.rating ? "h-4 w-4 fill-amber-400 text-amber-400" : "h-4 w-4 text-neutral-300"} aria-hidden />)}
                </span>
                <blockquote className="mt-3 text-[15px] leading-relaxed text-ink">“{r.comment}”</blockquote>
                <figcaption className="mt-4 text-[13px] font-semibold text-neutral-500">{r.customerName} · completed stay</figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
