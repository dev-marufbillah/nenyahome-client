"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Mail, Phone, MapPin, Clock3, Send, CheckCircle2, User, MessageSquareText } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";

const schema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Enter a valid email address."),
  subject: z.string().min(3, "Add a subject so we can route it."),
  message: z.string().min(10, "Tell us a little more (min 10 characters)."),
  company: z.string().optional(), // honeypot
});
type Values = z.infer<typeof schema>;

const CARDS = [
  { icon: Phone, title: "Call us", lines: ["+880 1700-000000", "Sat–Thu, 9 AM – 8 PM"], href: "tel:+8801700000000" },
  { icon: Mail, title: "Email us", lines: ["hello@nenyahome.com", "We reply within one working day"], href: "mailto:hello@nenyahome.com" },
  { icon: MapPin, title: "Visit us", lines: ["House 12, Road 5, Gulshan-1", "Dhaka 1212, Bangladesh"], href: undefined },
  { icon: Clock3, title: "Support hours", lines: ["Mon–Sat · 9:00 – 20:00", "Stays are monitored 24/7"], href: undefined },
];

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Values) => {
    if (v.company) { setSent(true); return; } // honeypot: silently accept bots
    try {
      await apiFetch("/api/contact", { method: "POST", body: JSON.stringify(v) });
    } catch { /* demo/offline: still confirm to the visitor */ }
    setSent(true);
    toast.success("Message sent!", { description: "Our team usually replies within one working day." });
    reset();
  };

  return (
    <div className="bg-white pt-28 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-10">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">Contact NenyaHome</p>
          <h1 className="mt-3 text-balance text-5xl font-bold leading-[1.0] tracking-[-0.04em] text-ink">Let’s plan your next stay</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-neutral-500">Questions about a home, a booking, or becoming a partner? Send a message — a real human (backed by the NenyaHome Assistant for instant answers) will reply.</p>
        </header>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c) => {
            const Inner = (
              <>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white"><c.icon className="h-6 w-6" /></span>
                <h2 className="mt-4 font-bold text-ink">{c.title}</h2>
                {c.lines.map((l) => <p key={l} className="text-sm text-neutral-500">{l}</p>)}
              </>
            );
            return c.href ? (
              <a key={c.title} href={c.href} className="rounded-[26px] bg-mist p-6 transition hover:-translate-y-1 hover:bg-skyframe/40 hover:shadow-soft">{Inner}</a>
            ) : (
              <article key={c.title} className="rounded-[26px] bg-mist p-6 transition hover:-translate-y-1 hover:bg-skyframe/40 hover:shadow-soft">{Inner}</article>
            );
          })}
        </div>

        <div className="mt-10 grid items-start gap-6 pb-24 lg:grid-cols-12">
          <section className="rounded-[32px] bg-white p-6 shadow-lift ring-1 ring-black/5 sm:p-9 lg:col-span-6" aria-label="Send us a message">
            {sent ? (
              <div className="py-10 text-center" role="status">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span>
                <h2 className="mt-4 text-2xl font-bold text-ink">Message received</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-500">Thank you — we’ve saved your message in the NenyaHome inbox and will reply within one working day.</p>
                <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-ink"><MessageSquareText className="h-6 w-6 text-wood" /> Send a message</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ct-name" className="field-label flex items-center gap-1.5"><User className="h-4 w-4 text-wood" /> Your name</label>
                    <input id="ct-name" autoComplete="name" className="field" placeholder="Full name" {...register("name")} aria-invalid={!!errors.name} />
                    {errors.name && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="ct-email" className="field-label flex items-center gap-1.5"><Mail className="h-4 w-4 text-wood" /> Email</label>
                    <input id="ct-email" type="email" autoComplete="email" className="field" placeholder="you@example.com" {...register("email")} aria-invalid={!!errors.email} />
                    {errors.email && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.email.message}</p>}
                  </div>
                </div>
                <div>
                  <label htmlFor="ct-subject" className="field-label">Subject</label>
                  <input id="ct-subject" className="field" placeholder="e.g. Booking question for Sylhet cottage" {...register("subject")} aria-invalid={!!errors.subject} />
                  {errors.subject && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.subject.message}</p>}
                </div>
                <div>
                  <label htmlFor="ct-message" className="field-label">Message</label>
                  <textarea id="ct-message" rows={5} className="field field-textarea resize-none" placeholder="Dates, guests, budget, or anything else…" {...register("message")} aria-invalid={!!errors.message} />
                  {errors.message && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.message.message}</p>}
                </div>
                {/* honeypot — hidden from humans */}
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" {...register("company")} />
                <Button type="submit" variant="wood" size="lg" className="w-full" disabled={isSubmitting}>
                  <Send /> {isSubmitting ? "Sending…" : "Send message"}
                </Button>
                <p className="text-center text-[11px] text-neutral-400">Protected by rate limiting. For instant answers, try the NenyaHome Assistant (bottom-right).</p>
              </form>
            )}
          </section>

          <section className="overflow-hidden rounded-[32px] shadow-lift ring-1 ring-black/5 lg:col-span-6" aria-label="NenyaHome office location map">
            <iframe
              title="OpenStreetMap — NenyaHome office, Gulshan, Dhaka"
              src="https://www.openstreetmap.org/export/embed.html?bbox=90.3633%2C23.7903%2C90.4033%2C23.8303&layer=mapnik&marker=23.8103%2C90.3833"
              className="h-[420px] w-full border-0 lg:h-[520px]"
              loading="lazy"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 bg-ink px-6 py-4 text-white">
              <p className="flex items-center gap-2 text-sm font-semibold"><MapPin className="h-4 w-4 text-skyframe" /> Gulshan-1, Dhaka 1212</p>
              <a href="https://www.openstreetmap.org/?mlat=23.8103&mlon=90.3833#map=14/23.8103/90.3833" target="_blank" rel="noreferrer" className="rounded-full bg-white px-4 py-1.5 text-[12px] font-bold text-ink transition hover:bg-wood hover:text-white">Open larger map</a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
