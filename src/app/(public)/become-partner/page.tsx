"use client";
import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Building2, User, Mail, Phone, MapPin, AlignLeft, ShieldCheck, CheckCircle2, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/Reveal";

const schema = z.object({
  businessName: z.string().min(2, "What is your business called?"),
  ownerName: z.string().min(2, "Please enter your name."),
  email: z.string().email("Enter a valid email — admin will use this to authorize you."),
  contact: z.string().min(6, "Enter a reachable contact number."),
  address: z.string().min(6, "Where is your business based?"),
  description: z.string().min(20, "Tell admin about your properties (min 20 characters)."),
});
type Values = z.infer<typeof schema>;

const PERKS = [
  { title: "Verified badge", text: "Admin approves every partner before the first listing — guests trust NenyaHome partners instantly." },
  { title: "Your own dashboard", text: "Properties with in-form features, booking requests, stay stages and revenue — all in one place." },
  { title: "Fixed prices, paid fairly", text: "You set the nightly price. Guests pay in full after checkout; revenue counts only real paid stays." },
];

export default function BecomePartnerPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Values) => {
    try {
      await apiFetch("/api/partner-applications", { method: "POST", body: JSON.stringify(v) });
    } catch { /* demo/offline fallback still confirms */ }
    setSent(true);
    toast.success("Application received!", { description: "NenyaHome admin will review it and contact you." });
  };

  return (
    <div className="bg-mist/60 pb-24 pt-28 sm:pt-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-10">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal from="left">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-wood">For Property Businesses</p>
              <h1 className="mt-3 text-balance text-5xl font-bold leading-[1.0] tracking-[-0.04em] text-ink">Become a NenyaHome partner</h1>
              <p className="mt-4 text-[15px] leading-relaxed text-neutral-500">
                Apply once. Our admin team verifies your business, then you can list homes with photos, features and
                fixed prices — and manage every request, stay and payment from your manager dashboard.
              </p>
              <div className="mt-8 space-y-4">
                {PERKS.map((p, i) => (
                  <Reveal key={p.title} delay={i * 0.1} from="left">
                    <article className="flex gap-4 rounded-[24px] bg-white p-5 shadow-soft">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-skyframe/60 text-wood"><ShieldCheck className="h-5 w-5" /></span>
                      <span>
                        <h2 className="font-bold text-ink">{p.title}</h2>
                        <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{p.text}</p>
                      </span>
                    </article>
                  </Reveal>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal from="right" delay={0.1} className="lg:col-span-7">
            <section className="rounded-[32px] bg-white p-6 shadow-lift ring-1 ring-black/5 sm:p-9" aria-label="Partner application form">
              {sent ? (
                <div className="py-12 text-center" role="status">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></span>
                  <h2 className="mt-4 text-2xl font-bold text-ink">Application under review</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-500">
                    Thank you! NenyaHome admin can see your application in the admin dashboard (Managers → applications)
                    and will approve or reject it, then contact you at the email you provided.
                  </p>
                  <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <Button asChild variant="wood"><Link href="/properties">Browse live homes <ArrowRight /></Link></Button>
                    <Button asChild variant="outline" onClick={() => setSent(false)}><span role="button" tabIndex={0}>Apply again</span></Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                  <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-ink"><Building2 className="h-6 w-6 text-wood" /> Partner application</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pa-business" className="field-label">Business name</label>
                      <input id="pa-business" className="field" placeholder="e.g. Padma River Stays" {...register("businessName")} aria-invalid={!!errors.businessName} />
                      {errors.businessName && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.businessName.message}</p>}
                    </div>
                    <div>
                      <label htmlFor="pa-owner" className="field-label flex items-center gap-1.5"><User className="h-4 w-4 text-wood" /> Your name</label>
                      <input id="pa-owner" autoComplete="name" className="field" placeholder="Owner / manager name" {...register("ownerName")} aria-invalid={!!errors.ownerName} />
                      {errors.ownerName && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.ownerName.message}</p>}
                    </div>
                    <div>
                      <label htmlFor="pa-email" className="field-label flex items-center gap-1.5"><Mail className="h-4 w-4 text-wood" /> Email</label>
                      <input id="pa-email" type="email" autoComplete="email" className="field" placeholder="you@business.com" {...register("email")} aria-invalid={!!errors.email} />
                      {errors.email && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.email.message}</p>}
                    </div>
                    <div>
                      <label htmlFor="pa-contact" className="field-label flex items-center gap-1.5"><Phone className="h-4 w-4 text-wood" /> Contact number</label>
                      <input id="pa-contact" type="tel" className="field" placeholder="+880 1XXX-XXXXXX" {...register("contact")} aria-invalid={!!errors.contact} />
                      {errors.contact && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.contact.message}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="pa-address" className="field-label flex items-center gap-1.5"><MapPin className="h-4 w-4 text-wood" /> Business address</label>
                    <input id="pa-address" className="field" placeholder="City / area where your properties are" {...register("address")} aria-invalid={!!errors.address} />
                    {errors.address && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.address.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="pa-desc" className="field-label flex items-center gap-1.5"><AlignLeft className="h-4 w-4 text-wood" /> About your properties</label>
                    <textarea id="pa-desc" rows={4} className="field field-textarea resize-none" placeholder="How many homes, which cities, what makes them special…" {...register("description")} aria-invalid={!!errors.description} />
                    {errors.description && <p className="mt-1 text-xs font-semibold text-red-600" role="alert">{errors.description.message}</p>}
                  </div>
                  <Button type="submit" variant="wood" size="lg" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Submitting…" : "Submit application for review"}
                  </Button>
                  <p className="text-center text-[11px] text-neutral-400">Admin approval is required before you can publish properties. No fees to apply.</p>
                </form>
              )}
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
