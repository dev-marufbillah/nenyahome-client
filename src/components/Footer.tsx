"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import XIcon from "./XIcon";
import { Facebook, Instagram, Mail, Phone, MapPin, Send, CheckCircle2 } from "lucide-react";
import { Logo } from "./Logo";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return;
    setSent(true);
  };
  return (
    <footer className="px-3 pb-3 pt-2 sm:px-6 sm:pb-6">
      <div className="relative overflow-hidden rounded-[36px] bg-ink text-white">
        <div className="relative z-10 grid gap-10 px-6 py-12 sm:px-10 lg:grid-cols-12 lg:px-14 lg:py-16">
          <div className="lg:col-span-4">
            <Logo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
              NenyaHome connects families and teams with verified property businesses across Bangladesh.
              Fixed nightly pricing, a server-calculated total, and payment only after your stay is completed.
            </p>
            <div className="mt-5 flex gap-2">
              {[
                { label: "Facebook", Icon: Facebook },
                { label: "Instagram", Icon: Instagram },
                { label: "X", Icon: XIcon },
              ].map(({ label, Icon }) => (
                <a key={label} href="#" aria-label={`NenyaHome on ${label}`} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-white/30 transition hover:bg-white hover:text-ink">
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Quick links" className="lg:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-widest text-skyframe">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link className="hover:text-white" href="/">Home</Link></li>
              <li><Link className="hover:text-white" href="/properties">Browse Properties</Link></li>
              <li><Link className="hover:text-white" href="/become-partner">Become a Partner</Link></li>
              <li><Link className="hover:text-white" href="/login">Login</Link></li>
              <li><Link className="hover:text-white" href="/register">Register</Link></li>
            </ul>
          </nav>

          <nav aria-label="Explore" className="lg:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-widest text-skyframe">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link className="hover:text-white" href="/about">About Us</Link></li>
              <li><Link className="hover:text-white" href="/contact">Contact</Link></li>
              <li><Link className="hover:text-white" href="/properties">Properties</Link></li>
              <li><Link className="hover:text-white" href="/properties?category=cat-villa">Villas</Link></li>
              <li><Link className="hover:text-white" href="/properties?category=cat-apartment">Apartments</Link></li>
            </ul>
          </nav>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-widest text-skyframe">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-skyframe" /> House 12, Road 5, Gulshan-1, Dhaka 1212</li>
              <li><a className="flex gap-2 hover:text-white" href="tel:+8801700000000"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-skyframe" /> +880 1700-000000</a></li>
              <li><a className="flex gap-2 hover:text-white" href="mailto:hello@nenyahome.com"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-skyframe" /> hello@nenyahome.com</a></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-widest text-skyframe">Stay in the loop</h3>
            <p className="mt-4 text-sm text-white/70">New verified homes, once a month. No spam.</p>
            {sent ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold"><CheckCircle2 className="h-4 w-4 text-skyframe" /> You’re on the list!</p>
            ) : (
              <form onSubmit={subscribe} className="mt-4 flex overflow-hidden rounded-full bg-white p-1.5">
                <label htmlFor="newsletter-email" className="sr-only">Email for newsletter</label>
                <input id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="w-full min-w-0 bg-transparent px-3 text-sm text-ink placeholder:text-neutral-400 focus:outline-none" />
                <button type="submit" aria-label="Subscribe" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-wood text-white transition hover:bg-wooddark">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div aria-hidden className="pointer-events-none relative z-0 -mb-3 select-none overflow-hidden px-4">
          <p className="whitespace-nowrap text-center text-[clamp(3rem,11vw,10rem)] font-bold leading-[0.8] tracking-[-0.05em] text-white/[0.07]">NenyaHome</p>
        </div>
        <div className="relative z-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 px-6 py-5 text-[13px] text-white/60 sm:flex-row sm:px-10">
          <p>© {new Date().getFullYear()} NenyaHome. All rights reserved.</p>
          <p>Your Dream • Property • Nest — verified homes across Bangladesh.</p>
        </div>
      </div>
    </footer>
  );
}
