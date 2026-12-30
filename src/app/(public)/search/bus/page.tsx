"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bus as BusIcon, Star, Clock, Wifi, MapPin, Users, SlidersHorizontal } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { BusSchedule, PaginationMeta } from "@/types";
import { inr, durationLabel, prettyTime, prettyDate } from "@/lib/format";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function BusSearchInner() {
  const sp = useSearchParams();
  const params = {
    from: sp.get("from") ?? "Bangalore",
    to: sp.get("to") ?? "Chennai",
    date: sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    passengers: Number(sp.get("passengers") ?? 1),
  };
  const [filters, setFilters] = useState({ sort: "departure", busClass: "", timeSlot: "", maxPrice: "" });
  const [page, setPage] = useState(1);

  const query = qs({
    ...params,
    sort: filters.sort,
    busClass: filters.busClass || undefined,
    timeSlot: filters.timeSlot || undefined,
    maxPrice: filters.maxPrice || undefined,
    page,
    limit: 10,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["bus-search", query],
    queryFn: () => api.getWithMeta<BusSchedule[]>(`/buses/search${query}`),
  });

  const buses = data?.data ?? [];
  const meta = data?.meta ?? null;

  return (
    <div className="container-app py-6">
      {/* Trip summary header */}
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <BusIcon className="h-5 w-5 text-brand-600" />
            {params.from} → {params.to}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {prettyDate(params.date)} · {params.passengers} passenger{params.passengers > 1 ? "s" : ""} · live seat counts
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm">Modify search</Button>
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="card h-fit p-4 lg:sticky lg:top-20" aria-label="Filters">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" /> Filters
          </p>
          <div className="mt-4 space-y-4">
            <Select label="Sort by" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
              <option value="departure">Departure time</option>
              <option value="price">Price (low → high)</option>
              <option value="duration">Duration (fastest)</option>
              <option value="rating">Operator rating</option>
            </Select>
            <Select label="Bus class" value={filters.busClass} onChange={(e) => setFilters({ ...filters, busClass: e.target.value })}>
              <option value="">All classes</option>
              <option value="SLEEPER">Sleeper</option>
              <option value="SEATER">Seater</option>
              <option value="AC">AC</option>
              <option value="NON_AC">Non-AC</option>
            </Select>
            <Select label="Departure slot" value={filters.timeSlot} onChange={(e) => setFilters({ ...filters, timeSlot: e.target.value })}>
              <option value="">Any time</option>
              <option value="morning">Morning (6 AM – 12 PM)</option>
              <option value="afternoon">Afternoon (12 – 6 PM)</option>
              <option value="evening">Evening (6 PM – 12 AM)</option>
              <option value="night">Night (12 – 6 AM)</option>
            </Select>
            <Input
              label="Max fare (₹)"
              type="number"
              min={100}
              placeholder="e.g. 1000"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
        </aside>

        {/* Results */}
        <section aria-label="Search results" className="space-y-3.5">
          {isLoading &&
            [1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}

          {isError && <ErrorState message="We couldn't load buses right now." onRetry={() => refetch()} />}

          {!isLoading && !isError && buses.length === 0 && (
            <EmptyState
              icon={<BusIcon className="h-6 w-6" />}
              title="No buses match your filters"
              description="Try clearing a filter or searching a nearby date. Trains or carpools might cover this route too."
              action={<Link href={`/search/train?from=${params.from}&to=${params.to}&date=${params.date}`}><Button variant="secondary" size="sm">Check trains instead</Button></Link>}
            />
          )}

          {buses.map((bus) => (
            <article key={bus.id} className="card p-4 transition-shadow hover:shadow-lifted sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">{bus.operator.name}</h2>
                    <Badge variant={bus.liveTracking ? "info" : "neutral"}>{bus.busClass.replaceAll("_", " ")}</Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-amber-500">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {bus.operator.rating}
                    <span className="text-slate-400">({bus.operator.ratingCount.toLocaleString("en-IN")} ratings)</span>
                  </p>
                  <div className="mt-3 flex items-center gap-4 sm:gap-6">
                    <div>
                      <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(bus.departureTime)}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{bus.from}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <Clock className="h-3 w-3" /> {durationLabel(bus.durationMinutes)}
                      </p>
                      <div className="mt-1 w-full max-w-32 border-t-2 border-dashed border-slate-200" aria-hidden />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(bus.arrivalTime)}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{bus.to}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {bus.amenities.slice(0, 3).map((a) => (
                      <Badge key={a} variant="neutral" className="!bg-slate-50">
                        <Wifi className="h-3 w-3 text-slate-400" /> {a}
                      </Badge>
                    ))}
                    <Badge variant={bus.seatsAvailable > 8 ? "success" : bus.seatsAvailable > 0 ? "warning" : "error"}>
                      <Users className="h-3 w-3" /> {bus.seatsAvailable} left
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:w-40 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="text-right">
                    <p className="text-xl font-extrabold text-slate-900">{inr(bus.fare)}</p>
                    <p className="text-[11px] text-slate-400">per seat</p>
                  </div>
                  <Link href={`/travel/bus/${bus.id}?date=${params.date}&passengers=${params.passengers}`}>
                    <Button size="sm" className="sm:w-32">Select seats</Button>
                  </Link>
                </div>
              </div>
            </article>
          ))}

          <Pagination meta={meta} onPage={setPage} />
        </section>
      </div>
    </div>
  );
}

export default function BusSearchPage() {
  return (
    <Suspense>
      <BusSearchInner />
    </Suspense>
  );
}
