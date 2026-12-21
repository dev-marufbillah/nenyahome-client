import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, ReceiptText, HeartHandshake, Eye, Search, ClipboardList, CalendarCheck2, KeyRound, ArrowRight, ChevronDown } from "lucide-react";
import { siteContent } from "@/lib/data";
import { Reveal, WordReveal } from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "About Us", description: "The story, mission and values behind NenyaHome — verified homes, transparent pricing, pay after you stay." };

const VALUES = [
  { icon: ShieldCheck, title: "Verified, always", text: "Partner businesses are reviewed by our admin team before listing. No anonymous listings, ever." },
  { icon: ReceiptText, title: "Radically transparent", text: "One fixed nightly price. The server calculates your total. No negotiation, no surprise quotations." },
  { icon: HeartHandshake, title: "Pay after you stay", text: "Enjoy first, pay later — the full amount only once your stay is completed. Trust, both ways." },
  { icon: Eye, title: "Real photos, real features", text: "Every inclusion is listed by name with its own photo, so the home you see is the home you get." },
];
const STEPS = [
  { icon: Search, title: "Explore", text: "Browse by category, location and price — all through live API queries." },
  { icon: ClipboardList, title: "Submit requirements", text: "Dates, guests and purpose. Your fixed total is calculated instantly by the server." },
  { icon: CalendarCheck2, title: "Manager confirms", text: "Confirmed → Preparation → In Progress → Completed, tracked in your dashboard." },
  { icon: KeyRound, title: "Stay, then pay", text: "Check out, then pay in full through secure checkout. One honest review follows." },
];
const FAQS = [
  { q: "When do I pay?", a: "Only after your stay is completed. Bookings start unpaid; the Pay Now button appears once the manager marks your stay Completed. Demo payments run in Stripe test mode — no real money moves." },
  { q: "Can I negotiate the price with the manager?", a: "Prices are fixed nightly rates set by the property business. Your total is always price-per-night × nights, calculated by the server at booking time — so what you see is exactly what you pay." },
  { q: "Who verifies the homes?", a: "NenyaHome admin approves every property business (partner application) and supervises listings, bookings and transactions. Managers see only their own properties." },
  { q: "What do the booking stages mean?", a: "Pending (awaiting manager) → Confirmed → Preparation (home being readied) → In Progress (you're checked in) → Completed (checked out, payment opens)." },
  { q: "Can I cancel?", a: "Customers can cancel freely while a booking is still Pending, right from the customer dashboard — no charge, ever, because nothing is paid in advance." },
];

export default function AboutPage() {
  return (
    <div className="bg-white pt-28 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-10">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">About NenyaHome</p>
          <h1 className="mt-3 text-balance text-5xl font-bold leading-[1.0] tracking-[-0.04em] text-ink sm:text-6xl">
            <WordReveal text="Your dream, property, nest" />
          </h1>
          <p className="mt-5 text-balance text-[17px] leading-relaxed text-neutral-500">
            NenyaHome began with a simple frustration: beautiful homes in Bangladesh were hard to find, harder to trust,
            and pricing was never clear. So we built the platform we wished existed — verified partners, exact inclusions,
            and payment that only happens after a happy checkout.
          </p>
        </Reveal>

        <Reveal className="mt-12">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[36px] shadow-lift sm:aspect-[21/9]">
            <Image src={siteContent.heroImage} alt="A modern NenyaHome villa managed by a verified partner" fill priority sizes="100vw" className="object-cover" />
            <span className="absolute bottom-5 left-5 rounded-full bg-white/95 px-4 py-2 text-[12px] font-bold text-ink shadow-soft">Verified partner homes · Dhaka to Cox&apos;s Bazar</span>
          </div>
        </Reveal>

        <section className="mt-20 grid items-center gap-10 lg:grid-cols-2" aria-label="Our mission">
          <Reveal from="left">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">Our Mission</p>
            <h2 className="mt-3 text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-ink">Make every stay feel like the brochure — only better</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-neutral-600">
              We connect customers directly with professional property businesses, then remove every source of anxiety:
              unclear prices, mystery photos, advance-payment pressure and silent booking statuses. In their place:
              a fixed number, a named manager, a visible timeline, and a review from a real completed stay.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/properties">Explore Properties <ArrowRight /></Link></Button>
              <Button asChild variant="outline" size="lg"><Link href="/contact">Talk to us</Link></Button>
            </div>
          </Reveal>
          <Reveal from="right" delay={0.1}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[32px] shadow-lift">
              <Image src={siteContent.bookPages[1].image} alt="Sunlit living room in a verified NenyaHome property" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" loading="lazy" />
            </div>
          </Reveal>
        </section>

        <section className="mt-24" aria-label="Our values">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">Our Values</p>
            <h2 className="mt-3 text-4xl font-bold tracking-[-0.03em] text-ink">Four promises in every booking</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.09} className="h-full">
                <article className="h-full rounded-[28px] bg-mist p-6 transition hover:-translate-y-1.5 hover:bg-white hover:shadow-lift">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white"><v.icon className="h-6 w-6" /></span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{v.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{v.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-24 rounded-[36px] bg-mist px-6 py-14 sm:px-12" aria-label="How NenyaHome works">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">How It Works</p>
            <h2 className="mt-3 text-4xl font-bold tracking-[-0.03em] text-ink">Four steps, zero surprises</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.1} className="h-full">
                <article className="h-full rounded-[24px] bg-white p-6 shadow-soft">
                  <span className="flex items-center justify-between"><s.icon className="h-7 w-7 text-wood" /><span className="text-3xl font-bold text-mist" aria-hidden>{String(i + 1).padStart(2, "0")}</span></span>
                  <h3 className="mt-4 font-bold text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{s.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-24 max-w-3xl pb-24" aria-label="Frequently asked questions">
          <Reveal className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">FAQ</p>
            <h2 className="mt-3 text-4xl font-bold tracking-[-0.03em] text-ink">Questions, answered plainly</h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.06}>
                <details className="group rounded-[22px] bg-mist px-6 py-1 open:bg-white open:shadow-soft open:ring-1 open:ring-black/5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-bold text-ink [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-wood transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="pb-5 text-sm leading-relaxed text-neutral-600">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-12 text-center">
            <Button asChild variant="wood" size="lg"><Link href="/properties">Explore Properties <ArrowRight /></Link></Button>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
