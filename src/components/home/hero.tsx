import Image from "next/image";
import { SearchWidget } from "./search-widget";

/**
 * Meel hero — reference screenshot: the provided road photograph fills the
 * section edge to edge, the headline and subtext sit dark on the image at
 * the upper-left (with a blinking typing caret), and the search card with
 * its four semicircle mode stones rises out of the hero's lower half.
 */
export function Hero() {
  return (
    <section className="relative isolate">
      {/* Full-bleed photograph */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Image
          src="/images/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_center]"
        />
        {/* Legibility veil at the text corner + fade into the page below */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-white/70 via-white/15 to-transparent sm:from-white/60"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-paper" />
      </div>

      <div className="wrap relative pb-16 pt-24 sm:pb-20 sm:pt-28 lg:pt-36">
        <h1 className="max-w-[13ch] text-[clamp(44px,7.5vw,80px)] font-extrabold leading-[1.02] tracking-[-0.025em] text-[#1e2420] drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]">
          Every road, rail
          <br />
          and runway.
        </h1>
        <p className="mt-4 max-w-xl text-[clamp(16px,2vw,23px)] font-medium leading-snug text-[#222824] drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
          Compare buses, trains and flights, or share a car with someone already going
          <span aria-hidden className="ml-1 inline-block h-[0.95em] w-[3px] translate-y-[2px] animate-caret bg-[#1e2420]" />
        </p>

        <div className="mt-12 sm:mt-16 lg:mt-20">
          <SearchWidget />
        </div>
      </div>
    </section>
  );
}
