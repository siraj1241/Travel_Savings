"use client";

import { useState } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import { SearchWidget, type Mode } from "./search-widget";

/**
 * Meel hero — reference screenshot: the provided road photograph fills the
 * section edge to edge with the dark headline + subtext directly on the
 * photo. Selecting the Flight mode crossfades the background to the user's
 * airplane-window sunset photo (window + wing kept right, warm cabin wall
 * behind the text). The photo ends in a hard edge into the page below.
 */

const ROAD_BG = "object-[85%_22%] sm:object-[85%_78%]";
/* window seal + wing sit right; warm cabin wall fills the left for the text */
const FLIGHT_BG = "object-[30%_40%] lg:object-[100%_24%]";

export function Hero() {
  const [mode, setMode] = useState<Mode>("bus");
  const isFlight = mode === "flight";

  return (
    <section className="relative isolate overflow-hidden">
      {/* Full-bleed photographs — crossfade between road and flight */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Image
          src="/images/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className={clsx("object-cover transition-opacity duration-500", ROAD_BG, isFlight ? "opacity-0" : "opacity-100")}
        />
        <Image
          src="/images/hero-flight.jpg"
          alt=""
          fill
          sizes="100vw"
          className={clsx("object-cover transition-opacity duration-500", FLIGHT_BG, isFlight ? "opacity-100" : "opacity-0")}
        />
        {/* Legibility veil — mobile only. The reference (desktop) has the
            text directly on the solid photo, so the veil hides at lg. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/30 to-transparent lg:hidden"
        />
      </div>

      <div className="wrap relative pb-8 pt-20 sm:pb-10 sm:pt-24 lg:pt-28">
        <h1 className="max-w-[13ch] text-[clamp(36px,5.2vw,60px)] font-extrabold leading-[1.04] tracking-[-0.02em] text-[#1e2420]">
          Every road, rail
          <br />
          and runway.
        </h1>
        <p className="mt-3.5 max-w-xl text-[clamp(15px,1.6vw,20px)] font-medium leading-snug text-[#222824]">
          Compare buses, trains and flights, or share
          <br className="hidden sm:block" /> a car with someone already going.
          <span aria-hidden className="ml-1 inline-block h-[0.95em] w-[3px] translate-y-[2px] animate-caret bg-[#1e2420]" />
        </p>

        <div className="mt-8 sm:mt-10 lg:mt-12">
          <SearchWidget mode={mode} onModeChange={setMode} />
        </div>
      </div>
    </section>
  );
}
