"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Star, Bus, TrainFront, Plane, Car, MapPin, ArrowRightFromLine, Heart, Clock } from "lucide-react";
import { DESTINATION_GUIDES } from "@/constants/content";
import { api } from "@/lib/api-client";
import { inr, prettyDate, prettyTime, durationLabel, cityDisplay } from "@/lib/format";
import type { Ride } from "@/types";
import { SectionHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { clsx } from "clsx";

const MODE_META = {
  BUS: { icon: Bus, label: "Bus" },
  TRAIN: { icon: TrainFront, label: "Train" },
  FLIGHT: { icon: Plane, label: "Flights" },
} as const;

/**
 * Popular destinations — reference cards built from the provided ZIP
 * photographs (Coorg, Goa, Jaipur, Kochi, Manali) with a heart toggle.
 */
export function PopularDestinations() {
  const [favourites, setFavourites] = useState<Record<string, boolean>>({});

  return (
    <section className="msec" aria-labelledby="destinations">
      <div className="wrap">
        <SectionHead
          title="Popular destinations"
          subtitle="Handpicked getaways with honest day budgets"
          action={
            <Link href="/search/bus" className="hidden items-center gap-1 text-small font-bold text-ink hover:text-honey-600 sm:flex">
              Explore all <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATION_GUIDES.map((d) => (
            <article key={d.city} className="mcard-flush group flex flex-col">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={d.image}
                  alt={`${d.city} — ${d.tagline}`}
                  fill
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <button
                  onClick={() => setFavourites((f) => ({ ...f, [d.city]: !f[d.city] }))}
                  aria-label={favourites[d.city] ? `Remove ${d.city} from favourites` : `Save ${d.city} to favourites`}
                  aria-pressed={!!favourites[d.city]}
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-paper-card/90 shadow-card backdrop-blur transition-transform hover:scale-110"
                >
                  <Heart className={clsx("h-4 w-4", favourites[d.city] ? "fill-meel-rose text-meel-rose" : "text-ink-soft")} />
                </button>
                <span className="mbadge absolute bottom-3 left-3 bg-paper-card/90 text-ink backdrop-blur">
                  <MapPin className="h-3 w-3 text-honey-600" /> {d.state}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-h3">{d.city}</h3>
                <p className="mt-0.5 text-small font-semibold text-honey-600">{d.tagline}</p>
                <p className="muted mt-2 line-clamp-2 text-body">{d.description}</p>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="text-tiny text-ink-faint">
                    <Clock className="mr-1 inline h-3 w-3" /> {d.bestSeason}
                  </span>
                  <Badge variant="neutral" className="num !py-1">
                    ~{inr(d.budgetPerDay)}/day
                  </Badge>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Popular bus / train / flight routes — computed live from the synced open-data inventory. */
export function PopularRoutes() {
  const { data, isLoading } = useQuery({
    queryKey: ["popular-routes"],
    queryFn: () => api.get<Record<string, { from: string; to: string; services: number; minFare: number }[]>>("/inventory/popular"),
  });

  return (
    <section className="msec bg-paper-deep" aria-labelledby="popular-routes">
      <div className="wrap">
        <SectionHead title="Popular routes" subtitle="Trending journeys travellers book every week — live fares from synced inventory" />
        <div className="grid gap-4 lg:grid-cols-3">
          {(Object.keys(MODE_META) as (keyof typeof MODE_META)[]).map((mode) => {
            const routes = (data?.[mode] ?? []).slice(0, 4);
            const Icon = MODE_META[mode].icon;
            const path = mode === "FLIGHT" ? "flight" : mode.toLowerCase();
            return (
              <div key={mode} className="mcard-flush">
                <div className="flex items-center gap-2.5 border-b border-stone-line px-4 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <h3 className="text-h4">{MODE_META[mode].label}</h3>
                </div>
                <ul className="divide-y divide-stone-line/70">
                  {isLoading &&
                    [1, 2, 3, 4].map((i) => <li key={i} className="h-[52px] animate-pulse bg-stone-chip/40" aria-hidden />)}
                  {!isLoading && routes.length === 0 && (
                    <li className="px-4 py-6 text-center text-small text-ink-faint">Inventory is syncing — back in a moment.</li>
                  )}
                  {routes.map((r) => (
                    <li key={`${r.from}-${r.to}`}>
                      <Link
                        href={`/search/${path}?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`}
                        className="group flex items-center justify-between px-4 py-3 transition-colors hover:bg-honey-50/60"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-body font-semibold text-ink">
                          <ArrowRightFromLine className="h-3.5 w-3.5 shrink-0 rotate-90 text-ink-faint" />
                          <span className="truncate">
                            {cityDisplay(r.from)} <span className="text-ink-faint">→</span> {cityDisplay(r.to)}
                          </span>
                        </span>
                        <span className="ml-3 shrink-0 text-right">
                          <span className="num block text-body font-bold text-ink">{inr(r.minFare)}</span>
                          <span className="num block text-tiny text-ink-faint">{r.services} services</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Car rides with free seats — reference journey-leg cards from the live API. */
export function FeaturedRides() {
  const { data: rides, isLoading } = useQuery({
    queryKey: ["featured-rides"],
    queryFn: () => api.get<Ride[]>("/rides/featured"),
  });
  const list = (rides ?? []).slice(0, 4);

  return (
    <section className="msec" aria-labelledby="featured-rides">
      <div className="wrap">
        <SectionHead
          title="Car rides with free seats"
          subtitle="Verified drivers, live seats — zero commission, fair prices"
          action={
            <Link href="/search/ride" className="hidden items-center gap-1 text-small font-bold text-ink hover:text-honey-600 sm:flex">
              Find a ride <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {isLoading &&
            [0, 1, 2, 3].map((i) => <div key={i} className="mcard h-48 animate-pulse" aria-hidden />)}
          {!isLoading && list.length === 0 && (
            <p className="col-span-full rounded-card border border-dashed border-stone-dark px-4 py-10 text-center text-body text-ink-faint">
              No rides published yet — be the first to share your route.
            </p>
          )}
          {list.map((r) => (
            <Link
              key={r.id}
              href={`/travel/ride/${r.id}?date=${r.date}`}
              className="mcard group flex flex-col p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
            >
              {/* Journey leg — time → duration/km → time */}
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="num text-h4 font-bold text-ink">{prettyTime(r.departureTime)}</p>
                  <p className="mt-0.5 max-w-20 truncate text-tiny text-ink-faint">{cityDisplay(r.from)}</p>
                </div>
                <div className="relative flex-1">
                  <span className="block h-px border-t-2 border-dotted border-stone-dark" aria-hidden />
                  <span className="num absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-pill bg-paper-deep px-2 text-tiny text-ink-soft">
                    {durationLabel(r.durationMinutes)} · {r.distanceKm} km
                  </span>
                </div>
                <div className="text-center">
                  <p className="num text-h4 font-bold text-ink">{prettyTime(r.arrivalTime)}</p>
                  <p className="mt-0.5 max-w-20 truncate text-tiny text-ink-faint">{cityDisplay(r.to)}</p>
                </div>
              </div>

              {/* Driver + vehicle */}
              <div className="mt-4 flex items-center gap-3 border-t border-stone-line pt-4">
                <Avatar name={r.driver.name} src={r.driver.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-body font-bold text-ink">{r.driver.name}</p>
                  <p className="flex items-center gap-1 text-tiny text-ink-soft">
                    <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                    <span className="num">{r.driver.rating}</span>
                    <span className="num">({r.driver.ratingCount})</span> · {r.vehicle.make} {r.vehicle.model}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <p className="num text-h3">{inr(r.pricePerSeat)}</p>
                  <p className="text-tiny text-ink-faint">per seat</p>
                </div>
              </div>

              {/* Seats + CTA */}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-line pt-4">
                {r.seatsAvailable > 0 ? (
                  <Badge variant={r.seatsAvailable <= 2 ? "warning" : "success"} className="num !normal-case">
                    {r.seatsAvailable} seat{r.seatsAvailable > 1 ? "s" : ""} left
                  </Badge>
                ) : (
                  <Badge variant="error" className="!normal-case">
                    Full
                  </Badge>
                )}
                {r.instantBooking && <Badge variant="info" className="!normal-case">Instant booking</Badge>}
                <span className="ml-auto flex items-center gap-1 text-small font-bold text-ink transition-colors group-hover:text-honey-600">
                  View ride <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
