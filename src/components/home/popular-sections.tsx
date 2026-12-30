"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Star, Clock, Bus, TrainFront, Plane, Car, MapPin, ChevronRight } from "lucide-react";
import { DESTINATION_GUIDES } from "@/constants/content";
import { api } from "@/lib/api-client";
import { inr, prettyDate, prettyTime, durationLabel } from "@/lib/format";
import type { Ride } from "@/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { clsx } from "clsx";

const MODE_META = {
  BUS: { icon: Bus, label: "Bus" },
  TRAIN: { icon: TrainFront, label: "Train" },
  FLIGHT: { icon: Plane, label: "Flight" },
} as const;

/** JSX cannot use computed member tags — resolve the icon dynamically. */
function TabIcon({ icon: Icon, active }: { icon: keyof typeof MODE_META extends never ? never : typeof Bus; active: boolean }) {
  return <Icon className={active ? "h-4 w-4 text-brand-600" : "h-4 w-4 text-slate-400"} />;
}

/** Popular bus / train / flight routes — computed live from the synced open-data inventory. */
export function PopularRoutes() {
  const [mode, setMode] = useState<keyof typeof MODE_META>("BUS");
  const { data, isLoading } = useQuery({
    queryKey: ["popular-routes"],
    queryFn: () =>
      api.get<Record<string, { from: string; to: string; services: number; minFare: number }[]>>("/inventory/popular"),
  });
  const routes = data?.[mode] ?? [];
  const Icon = MODE_META[mode].icon;

  return (
    <section className="container-app py-12" aria-labelledby="popular-routes">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 id="popular-routes" className="section-title">Popular routes</h2>
          <p className="mt-1 text-sm text-slate-500">Trending journeys travellers book every week</p>
        </div>
        <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1.5" role="tablist" aria-label="Route type">
          {(Object.keys(MODE_META) as (keyof typeof MODE_META)[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={clsx(
                "flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-all",
                mode === m ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              <TabIcon icon={MODE_META[m].icon} active={mode === m} />
              {MODE_META[m].label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading &&
          [1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="card h-20 animate-pulse" aria-hidden />)}
        {!isLoading && routes.length === 0 && (
          <p className="col-span-full py-6 text-center text-sm text-slate-400">Inventory is syncing — refresh in a moment.</p>
        )}
        {routes.map((r) => (
          <Link
            key={`${r.from}-${r.to}`}
            href={`/search/${mode.toLowerCase()}?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`}
            className="card group flex items-center justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lifted"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  {r.from} <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden /> {r.to}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{r.services} services found</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-extrabold text-slate-900">{inr(r.minFare)}</p>
              <p className="flex items-center justify-end gap-0.5 text-[11px] font-medium text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">
                Book now <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Destination guides with images from search. */
export function PopularDestinations() {
  return (
    <section className="bg-white py-12" aria-labelledby="destinations">
      <div className="container-app">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 id="destinations" className="section-title">Popular destinations</h2>
            <p className="mt-1 text-sm text-slate-500">Handpicked getaways with local guides and honest budgets</p>
          </div>
          <Link href="/help" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:underline sm:flex">
            Explore all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATION_GUIDES.slice(0, 6).map((d) => (
            <Card key={d.city} hoverable className="overflow-hidden p-0">
              <div
                className="relative h-40 bg-brand-700 bg-cover bg-center"
                style={{ backgroundImage: `linear-gradient(135deg, #1d63f1cc, #152554cc), url('https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=60')` }}
                aria-hidden
              >
                <span className="chip absolute bottom-3 left-3 bg-white/90 text-brand-800">
                  <MapPin className="h-3 w-3" /> {d.state}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">{d.city}</h3>
                  <Badge variant="accent">~{inr(d.budgetPerDay)}/day</Badge>
                </div>
                <p className="mt-1 text-xs font-medium text-brand-600">{d.tagline}</p>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{d.description}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Best season: {d.bestSeason}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Live upcoming carpool rides from the API. */
export function FeaturedRides() {
  const { data: rides, isLoading } = useQuery({
    queryKey: ["featured-rides"],
    queryFn: () => api.get<Ride[]>("/rides/featured"),
  });

  return (
    <section className="container-app py-12" aria-labelledby="featured-rides">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 id="featured-rides" className="section-title flex items-center gap-2">
            <Car className="h-6 w-6 text-accent-500" /> Carpool rides near you
          </h2>
          <p className="mt-1 text-sm text-slate-500">Verified drivers, live seats — zero commission, fair prices</p>
        </div>
        <Link href="/search/ride" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:underline sm:flex">
          Find a ride <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {(rides ?? []).slice(0, 4).map((r) => (
          <Card key={r.id} hoverable className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatar name={r.driver.name} src={r.driver.avatarUrl} />
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-sm font-bold text-slate-800">
                  {r.driver.name}
                  {r.driver.verified && <Badge variant="success" className="!px-1.5 !py-0 text-[10px]">✔</Badge>}
                </p>
                <p className="flex items-center gap-1 text-xs text-amber-500">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r.driver.rating} ({r.driver.ratingCount})
                </p>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">{r.from} → {r.to}</p>
              <p className="mt-0.5 text-xs text-slate-500">{prettyDate(r.date)} · {prettyTime(r.departureTime)}</p>
            </div>
            <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="text-xs text-slate-500">
                <p>{r.vehicle.make} {r.vehicle.model}</p>
                <p className="font-semibold text-emerald-600">{r.seatsAvailable} seat{(r.seatsAvailable ?? 1) > 1 ? "s" : ""} left</p>
              </div>
              <p className="text-sm font-extrabold text-slate-900">{inr(r.pricePerSeat)}<span className="text-xs font-normal text-slate-400">/seat</span></p>
            </div>
            <Link
              href={`/travel/ride/${r.id}?date=${r.date}`}
              className="flex h-9 items-center justify-center rounded-xl bg-accent-50 text-sm font-bold text-accent-700 transition-colors hover:bg-accent-100"
            >
              View ride
            </Link>
          </Card>
        ))}
        {rides === null &&
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-44 animate-pulse" aria-hidden />
          ))}
        {isLoading && [0, 1, 2, 3].map((i) => <div key={i} className="card h-44 animate-pulse" aria-hidden />)}
      </div>
    </section>
  );
}

/** Section title helper re-used by trust sections. */
export function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}
