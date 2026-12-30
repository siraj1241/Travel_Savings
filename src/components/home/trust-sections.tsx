"use client";

import { useState } from "react";
import { Layers, PiggyBank, Sparkles, ShieldCheck, Star, ChevronDown, BadgeCheck, ArrowRight } from "lucide-react";
import { TRAVEL_PACKAGES, TESTIMONIALS, FAQS, WHY_US } from "@/constants/content";
import { inr } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { clsx } from "clsx";

const ICONS = { Layers, PiggyBank, Sparkles, ShieldCheck } as const;

export function WhyUs() {
  return (
    <section className="bg-white py-12" aria-labelledby="why-us">
      <div className="container-app">
        <div className="mb-6">
          <h2 id="why-us" className="section-title">Why travellers pick TravelSaver</h2>
          <p className="mt-1 text-sm text-slate-500">Built on honesty — the things booking apps usually hide</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_US.map((w) => {
            const Icon = ICONS[w.icon as keyof typeof ICONS] ?? Sparkles;
            return (
              <Card key={w.title} className="transition-shadow hover:shadow-lifted">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="h-5.5 w-5.5 h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900">{w.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{w.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Packages() {
  return (
    <section className="container-app py-12" aria-labelledby="packages">
      <div className="mb-6">
        <h2 id="packages" className="section-title">Recommended travel packages</h2>
        <p className="mt-1 text-sm text-slate-500">Curated stays + transfers, priced without games</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TRAVEL_PACKAGES.map((p) => (
          <Card key={p.id} hoverable className="flex flex-col overflow-hidden p-0">
            <div
              className="relative flex h-32 items-end bg-slate-800 bg-cover bg-center p-3"
              style={{ backgroundImage: `linear-gradient(160deg, #1a3c8dcc, #15255499), url('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=60')` }}
              aria-hidden
            >
              {p.tag && <span className="chip bg-accent-500 text-white">{p.tag}</span>}
              <p className="mt-auto text-xs font-semibold text-white/90">{p.destination} · {p.nights}N / {p.days}D</p>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-sm font-bold leading-snug text-slate-900">{p.title}</h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.rating}
                <span className="text-slate-400">· {p.includes.length} inclusions</span>
              </p>
              <ul className="mt-2.5 space-y-1">
                {p.includes.slice(0, 3).map((i) => (
                  <li key={i} className="flex items-center gap-1.5 text-xs text-slate-500">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" /> {i}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-3">
                <p className="text-base font-extrabold text-slate-900">
                  {inr(p.price)} <span className="text-xs font-medium text-slate-400 line-through">{inr(p.originalPrice)}</span>
                </p>
                <p className="text-[11px] text-emerald-600">Save {Math.round((1 - p.price / p.originalPrice) * 100)}% · per person</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function Testimonials() {
  return (
    <section className="bg-white py-12" aria-labelledby="testimonials">
      <div className="container-app">
        <div className="mb-6">
          <h2 id="testimonials" className="section-title">Loved by 2M+ travellers</h2>
          <p className="mt-1 text-sm text-slate-500">Real words from people who booked, rode and got refunded on time</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Card key={i} className="flex flex-col gap-3 bg-slate-50/60">
              <div className="flex items-center gap-3">
                <Avatar name={t.name} />
                <div>
                  <p className="text-sm font-bold text-slate-800">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.city}</p>
                </div>
                <span className="ml-auto flex gap-0.5" aria-label={`${t.rating} star rating`}>
                  {Array.from({ length: t.rating }).map((_, s) => (
                    <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">“{t.text}”</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="container-app py-12" aria-labelledby="faq">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 text-center">
          <h2 id="faq" className="section-title">Frequently asked questions</h2>
          <p className="mt-1 text-sm text-slate-500">Everything about booking, carpooling and refunds</p>
        </div>
        <div className="space-y-2.5">
          {FAQS.map((f, i) => (
            <div key={i} className="card overflow-hidden p-0">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                aria-controls={`faq-${i}`}
                className="flex w-full items-center justify-between gap-4 p-4 text-left"
              >
                <span className="text-sm font-semibold text-slate-800">{f.q}</span>
                <ChevronDown className={clsx("h-4.5 h-5 w-5 shrink-0 text-slate-400 transition-transform", open === i && "rotate-180 text-brand-600")} />
              </button>
              <div id={`faq-${i}`} className={clsx("grid transition-all", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <div className="overflow-hidden">
                  <p className="border-t border-slate-100 px-4 py-3.5 text-sm leading-relaxed text-slate-500">{f.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Still stuck?{" "}
          <a href="/help" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
            Visit help &amp; support <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </p>
      </div>
    </section>
  );
}
