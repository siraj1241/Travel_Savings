import Image from "next/image";
import { ShieldCheck, PiggyBank, Sparkles } from "lucide-react";
import { SearchWidget } from "./search-widget";

/**
 * Meel hero — reference layout: the headline "Every road, rail and runway.",
 * the supporting line, the provided hero photograph, then the search grid.
 * Paper background, honey accents; no stock imagery.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-paper">
      <div className="wrap grid items-center gap-8 pb-6 pt-10 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <div>
          <span className="mbadge bg-honey-100 text-honey-800">
            <Sparkles className="h-3.5 w-3.5" /> AI trip assistant built in
          </span>
          <h1 className="mt-4 text-h1 sm:text-h0">
            Every road, rail<br />and runway.
          </h1>
          <p className="muted mt-4 max-w-xl text-[17px] leading-relaxed">
            Compare buses, trains and flights, or share a car with someone already going. The full price first,
            honest availability, refunds you can track.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-small font-semibold text-ink-soft">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-meel-emerald" /> Secure payments
            </span>
            <span className="flex items-center gap-1.5">
              <PiggyBank className="h-4 w-4 text-honey-500" /> 0% driver commission
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-meel-violet" /> No fake availability, ever
            </span>
          </div>
        </div>
        <div className="mcard-flush relative aspect-[16/10] lg:aspect-auto lg:h-[360px]">
          <Image
            src="/images/hero.jpg"
            alt="A traveller looking over a hillside road at golden hour"
            fill
            priority
            sizes="(min-width: 1024px) 540px, 100vw"
            className="object-cover"
          />
        </div>
      </div>
      <div className="wrap pb-12">
        <SearchWidget />
      </div>
    </section>
  );
}
