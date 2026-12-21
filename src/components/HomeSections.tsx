import Link from "next/link";
import Image from "next/image";
import { Search, ClipboardList, CalendarCheck2, KeyRound, ShieldCheck, CalendarRange, ReceiptText, LayoutDashboard, LockKeyhole, Star, ArrowRight, ArrowUpRight, Quote } from "lucide-react";
import type { CategoryRec, PropertyRec, ReviewRec } from "@/lib/data";
import { Reveal, WordReveal } from "./Reveal";
import PropertyCard from "./PropertyCard";
import { Button } from "./ui/button";

export function SectionHeading({ eyebrow, title, sub, align = "center" }: { eyebrow: string; title: string; sub?: string; align?: "center" | "left" }) {
  const centered = align === "center";
  return (
    <Reveal className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className={`inline-flex items-center gap-2 rounded-full bg-mist px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.24em] text-wood ${centered ? "" : ""}`}>{eyebrow}</p>
      <h2 className="mt-4 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">
        <WordReveal text={title} />
      </h2>
      {sub && <p className="mt-4 text-[15px] leading-relaxed text-neutral-500">{sub}</p>}
    </Reveal>
  );
}

export function FeaturedSection({ properties }: { properties: PropertyRec[] }) {
  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Featured properties">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Featured Properties" title="Homes our guests keep coming back to" sub="Hand-verified homes with real photos, exact inclusions and one fixed nightly price. Pay only after your stay." />
        {properties.length === 0 ? (
          <Reveal className="mx-auto mt-12 max-w-lg rounded-[28px] bg-mist p-10 text-center">
            <p className="text-lg font-bold text-ink">Featured homes are on their way</p>
            <p className="mt-2 text-sm text-neutral-500">Our verified partners are preparing their homes. Browse all properties meanwhile.</p>
            <Button asChild className="mt-5"><Link href="/properties">Browse Properties</Link></Button>
          </Reveal>
        ) : (
          <>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((p, i) => (
                <Reveal key={p.id} delay={(i % 3) * 0.1} className="h-full">
                  <PropertyCard property={p} />
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-12 text-center">
              <Button asChild variant="outline" size="lg"><Link href="/properties">View all properties <ArrowRight /></Link></Button>
            </Reveal>
          </>
        )}
      </div>
    </section>
  );
}

const STEPS = [
  { icon: Search, title: "Explore", text: "Browse verified apartments, villas, duplexes, cottages and family homes with real photos and full feature lists." },
  { icon: ClipboardList, title: "Submit your requirements", text: "Send dates, guests and your purpose of stay. The server instantly calculates your exact total — fixed, no negotiation." },
  { icon: CalendarCheck2, title: "Confirm booking", text: "The property manager accepts or rejects. Track every stage: Confirmed → Preparation → In Progress → Completed." },
  { icon: KeyRound, title: "Enjoy your stay, then pay", text: "Check in, relax, check out — and only then pay the full amount securely. One review keeps the community honest." },
];

export function HowItWorks() {
  return (
    <section className="bg-mist px-4 py-20 sm:px-10 sm:py-28" aria-label="How NenyaHome works">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="How NenyaHome Works" title="From search to keys in four calm steps" />
        <div className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div aria-hidden className="absolute left-0 right-0 top-10 hidden border-t-2 border-dashed border-wood/30 lg:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.12} className="h-full">
              <article className="group relative h-full rounded-[28px] bg-white p-6 shadow-soft transition duration-500 hover:-translate-y-1.5 hover:shadow-lift">
                <span className="relative z-10 grid h-14 w-14 place-items-center rounded-full bg-ink text-white shadow-soft transition group-hover:bg-wood">
                  <s.icon className="h-6 w-6" />
                </span>
                <span className="absolute right-6 top-5 text-4xl font-bold text-mist transition group-hover:text-skyframe" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-5 text-xl font-bold tracking-tight text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{s.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoriesSection({ categories, counts }: { categories: CategoryRec[]; counts: Record<string, number> }) {
  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Property categories">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Browse by Category" title="Every kind of stay, one trusted shelf" sub="From Gulshan penthouses to tea-garden cottages — pick the shape of your next stay." />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.08} className="h-full">
              <Link href={`/properties?category=${encodeURIComponent(c.id)}`} className="group relative block h-full min-h-[260px] overflow-hidden rounded-[28px] shadow-soft" aria-label={`Browse ${c.name} properties`}>
                <Image src={c.image} alt={`${c.name} — ${c.description}`} fill sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 20vw" className="object-cover transition duration-700 group-hover:scale-110" loading="lazy" />
                <span aria-hidden className="absolute inset-0 bg-ink/25 transition group-hover:bg-ink/35" />
                <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="flex items-center justify-between">
                    <span className="text-xl font-bold tracking-tight">{c.name}</span>
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-soft transition group-hover:bg-wood group-hover:text-white"><ArrowUpRight className="h-4 w-4" /></span>
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-white/85">{c.description}</span>
                  <span className="mt-2.5 inline-block rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur">{counts[c.id] ?? 0} home(s)</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const WHY = [
  { icon: ShieldCheck, title: "Verified Partners", text: "Every property business is reviewed by NenyaHome admin before its first listing goes live." },
  { icon: CalendarRange, title: "Flexible Options", text: "Apartments to villas, 1-night city stays to month-long family retreats — filters for every need." },
  { icon: ReceiptText, title: "Transparent Pricing", text: "Total = nightly price × nights, calculated by the server. No negotiation, no hidden extras." },
  { icon: LayoutDashboard, title: "Easy Booking Management", text: "One dashboard tracks requests, stays, payments and reviews from pending to completed." },
  { icon: LockKeyhole, title: "Secure Online Payments", text: "Pay the full amount only after checkout, through verified test-mode checkout in our demo." },
];

export function WhySection() {
  return (
    <section className="bg-mist px-4 py-20 sm:px-10 sm:py-28" aria-label="Why choose NenyaHome">
      <div className="mx-auto max-w-7xl">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading align="left" eyebrow="Why Choose NenyaHome" title="Built the way booking should feel" sub="Calm, exact and honest — the same rounded, pill-button language from hero to dashboard." />
            <Reveal delay={0.15} className="mt-8">
              <Button asChild size="lg"><Link href="/about">More about us <ArrowRight /></Link></Button>
            </Reveal>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
            {WHY.map((w, i) => (
              <Reveal key={w.title} delay={i * 0.09} from={i % 2 ? "right" : "left"} className={i === WHY.length - 1 ? "sm:col-span-2" : "h-full"}>
                <article className="flex h-full gap-4 rounded-[24px] bg-white p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-skyframe/60 text-ink"><w.icon className="h-6 w-6 text-wood" /></span>
                  <span>
                    <h3 className="text-[17px] font-bold tracking-tight text-ink">{w.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-600">{w.text}</p>
                  </span>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Testimonials({ reviews }: { reviews: (ReviewRec & { propertyName: string; location: string })[] }) {
  if (!reviews.length) return null;
  return (
    <section className="bg-white px-4 py-20 sm:px-10 sm:py-28" aria-label="Guest testimonials">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Guest Stories" title="Stays that ended with five stars" sub="Real reviews from completed NenyaHome stays — one review per booking, only after checkout." />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {reviews.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.1} className="h-full">
              <figure className="flex h-full flex-col rounded-[28px] bg-mist p-7 shadow-soft transition hover:-translate-y-1.5 hover:shadow-lift">
                <Quote className="h-7 w-7 fill-skyframe text-skyframe" aria-hidden />
                <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink">“{r.comment}”</blockquote>
                <span className="mt-4 flex gap-0.5" aria-label={`Rated ${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= r.rating ? "h-4 w-4 fill-amber-400 text-amber-400" : "h-4 w-4 text-neutral-300"} aria-hidden />)}
                </span>
                <figcaption className="mt-4 flex items-center gap-3 border-t border-black/5 pt-4">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden>{r.customerName.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                  <span>
                    <span className="block text-sm font-bold text-ink">{r.customerName}</span>
                    <span className="block text-xs text-neutral-500">{r.propertyName} · {r.location}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PartnerCTA() {
  return (
    <section className="bg-white px-3 pb-6 sm:px-6" aria-label="Become a property partner">
      <Reveal className="mx-auto max-w-[1600px]">
        <div className="relative overflow-hidden rounded-[36px] bg-ink px-6 py-14 text-white sm:px-12 lg:px-16">
          <div aria-hidden className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-wood/40 blur-3xl" />
          <div aria-hidden className="absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-skyframe/25 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-skyframe">For Property Businesses</p>
              <h2 className="mt-3 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.035em] sm:text-5xl">
                <WordReveal text="List your homes on NenyaHome" />
              </h2>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/75">
                Manage properties, requests and stays from one dashboard. Fixed pricing you control, verified guests,
                and revenue that lands only when the stay is completed — transparent for everyone.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="wood" size="lg"><Link href="/become-partner">Become a Property Partner <ArrowRight /></Link></Button>
                <Button asChild variant="white" size="lg"><Link href="/contact">Talk to our team</Link></Button>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-3 lg:col-span-5">
              {[
                { k: "274+", v: "stays hosted" },
                { k: "5", v: "home categories" },
                { k: "0", v: "advance payments" },
              ].map((s) => (
                <div key={s.v} className="rounded-[22px] bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur">
                  <dd className="text-2xl font-bold tracking-tight sm:text-3xl">{s.k}</dd>
                  <dt className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-white/65">{s.v}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
