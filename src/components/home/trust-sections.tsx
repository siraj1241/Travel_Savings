"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Layers, PiggyBank, Sparkles, ShieldCheck, Star, ChevronDown, BadgeCheck, ArrowRight } from "lucide-react";
import { TRAVEL_PACKAGES, TESTIMONIALS, FAQS, WHY_US } from "@/constants/content";
import { inr } from "@/lib/format";
import { SectionHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { clsx } from "clsx";

const ICONS = { Layers, PiggyBank, Sparkles, ShieldCheck, Star } as const;

/** Why travellers choose Meel — reference four promises + the assistant CTA. */
export function WhyUs() {
  return (
    <section className="msec bg-paper-deep" aria-labelledby="why-us">
      <div className="wrap">
        <SectionHead title="Why travellers choose meel" subtitle="The things booking apps usually hide — shown up front" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_US.map((w) => {
            const Icon = ICONS[w.icon as keyof typeof ICONS] ?? Sparkles;
            return (
              <div key={w.title} className="mcard p-5 transition-shadow hover:shadow-lift">
                <span className="flex h-11 w-11 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-h4">{w.title}</h3>
                <p className="muted mt-1.5 text-body leading-relaxed">{w.description}</p>
              </div>
            );
          })}
        </div>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent("meel:open-chat"))}
          className="mt-6 inline-flex items-center gap-2 rounded-field bg-ink px-6 py-3.5 text-body font-bold text-paper-card shadow-card transition-colors hover:bg-ink-soft"
        >
          <Sparkles className="h-4 w-4 text-meel-violet" /> Plan with the assistant
        </button>
      </div>
    </section>
  );
}

/** Recommended packages — reference trio with the provided photographs. */
export function Packages() {
  return (
    <section className="msec" aria-labelledby="packages">
      <div className="wrap">
        <SectionHead title="Recommended packages" subtitle="Curated stays and transfers, priced without games" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRAVEL_PACKAGES.map((p) => (
            <article key={p.id} className="mcard-flush group flex flex-col">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={p.image}
                  alt={p.title}
                  fill
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                {p.tag && <span className="mbadge absolute left-3 top-3 bg-honey-400 text-ink">{p.tag}</span>}
                <span className="num mbadge absolute bottom-3 left-3 bg-paper-card/90 text-ink backdrop-blur">
                  {p.nights}N / {p.days}D
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-h4">{p.title}</h3>
                <p className="mt-1 flex items-center gap-1 text-small text-ink-soft">
                  <Star className="h-3.5 w-3.5 fill-honey-400 text-honey-400" />
                  <span className="num">{p.rating}</span> · {p.destination}
                </p>
                <ul className="mt-3 space-y-1.5">
                  {p.includes.slice(0, 3).map((i) => (
                    <li key={i} className="flex items-start gap-1.5 text-small text-ink-soft">
                      <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-meel-emerald" /> {i}
                    </li>
                  ))}
                </ul>
                <p className="num mt-4 border-t border-stone-line pt-3 text-h3">
                  {inr(p.price)} <span className="text-tiny font-normal text-ink-faint">per person</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Testimonials() {
  return (
    <section className="msec bg-paper-deep" aria-labelledby="testimonials">
      <div className="wrap">
        <SectionHead title="Loved by travellers" subtitle="Real words from people who booked, rode and got refunded on time" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="mcard flex flex-col gap-3 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={t.name} />
                <div>
                  <p className="text-body font-bold text-ink">{t.name}</p>
                  <p className="text-tiny text-ink-faint">{t.city}</p>
                </div>
                <span className="ml-auto flex gap-0.5" aria-label={`${t.rating} star rating`}>
                  {Array.from({ length: t.rating }).map((_, s) => (
                    <Star key={s} className="h-3.5 w-3.5 fill-honey-400 text-honey-400" />
                  ))}
                </span>
              </div>
              <blockquote className="text-body leading-relaxed text-ink-soft">“{t.text}”</blockquote>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="msec" aria-labelledby="faq">
      <div className="wrap">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 text-center">
            <h2 id="faq" className="text-h2">
              Frequently asked questions
            </h2>
            <p className="muted mt-1.5">Everything about booking, ride sharing and refunds</p>
          </div>
          <div className="space-y-2.5">
            {FAQS.map((f, i) => (
              <div key={i} className="mcard overflow-hidden">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                  aria-controls={`faq-${i}`}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left"
                >
                  <span className="text-body font-semibold text-ink">{f.q}</span>
                  <ChevronDown className={clsx("h-5 w-5 shrink-0 text-ink-faint transition-transform", open === i && "rotate-180 text-honey-600")} />
                </button>
                <div id={`faq-${i}`} className={clsx("grid transition-all", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className="overflow-hidden">
                    <p className="border-t border-stone-line/70 px-4 py-3.5 text-body leading-relaxed text-ink-soft">{f.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-body text-ink-soft">
            Still stuck?{" "}
            <Link href="/help" className="inline-flex items-center gap-1 font-bold text-ink hover:text-honey-600">
              Visit help &amp; support <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
