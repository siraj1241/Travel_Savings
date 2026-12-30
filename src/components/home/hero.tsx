"use client";

import { Sparkles, ShieldCheck, PiggyBank } from "lucide-react";
import { SearchWidget } from "./search-widget";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-brand-600 pb-10 pt-12 sm:pb-14 sm:pt-16">
      {/* Decorative pattern (no heavy imagery, keeps LCP fast) */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 20%, rgba(255,255,255,.35) 0, transparent 40%), radial-gradient(circle at 85% 70%, rgba(255,255,255,.25) 0, transparent 45%)",
        }}
      />
      <div className="container-app relative">
        <div className="mx-auto max-w-2xl text-center text-white">
          <span className="chip mx-auto bg-white/15 text-white backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> AI trip assistant built in
          </span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Every journey, one app.
            <span className="block text-brand-200">Compare. Book. Save.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-brand-100 sm:text-base">
            Buses, trains, flights and verified carpool rides across India — with live prices,
            honest availability and refunds without the runaround.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-brand-100">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Secure payments</span>
            <span className="flex items-center gap-1.5"><PiggyBank className="h-4 w-4" /> 0% driver commission</span>
            <span className="flex items-center gap-1.5"><Sparkles className="h-4 w-4" /> No fake availability, ever</span>
          </div>
        </div>
        <div className="mt-8">
          <SearchWidget />
        </div>
      </div>
    </section>
  );
}
