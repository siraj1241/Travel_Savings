import Image from "next/image";
import { SearchWidget } from "./search-widget";

/**
 * Meel hero — reference screenshot: the provided road photograph fills the
 * section edge to edge with NO overlay (dark headline + subtext sit
 * directly on the misty part of the photo), and the photo ends in a hard
 * edge into the page background below the search card.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Full-bleed photograph — solid, un-veiled, like the reference */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Image
          src="/images/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          /* phones frame the misty upper valley so the headline reads; the
             reference desktop crop puts the milestone stone large in the
             right foreground with the S-curve central (object 85% 78%) */
          className="object-cover object-[85%_22%] sm:object-[85%_78%]"
        />
        {/* Legibility veil — mobile only. The reference (desktop) has the
            text directly on the solid photo, so the veil hides at lg. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-white/60 via-white/10 to-transparent lg:hidden"
        />
      </div>

      <div className="wrap relative pb-10 pt-24 sm:pb-12 sm:pt-28 lg:pt-36">
        <h1 className="max-w-[13ch] text-[clamp(44px,7.5vw,80px)] font-extrabold leading-[1.02] tracking-[-0.025em] text-[#1e2420]">
          Every road, rail
          <br />
          and runway.
        </h1>
        <p className="mt-4 max-w-xl text-[clamp(16px,2vw,23px)] font-medium leading-snug text-[#222824]">
          Compare buses, trains and flights, or share
          <br className="hidden sm:block" /> a car with someone already going.
          <span aria-hidden className="ml-1 inline-block h-[0.95em] w-[3px] translate-y-[2px] animate-caret bg-[#1e2420]" />
        </p>

        <div className="mt-10 sm:mt-14 lg:mt-16">
          <SearchWidget />
        </div>
      </div>
    </section>
  );
}
