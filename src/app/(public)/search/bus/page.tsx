"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bus as BusIcon, Star, Wifi, Users, SlidersHorizontal, Search } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { BusSchedule, PaginationMeta } from "@/types";
import { inr, durationLabel, prettyTime, prettyDate, cityDisplay } from "@/lib/format";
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
    <div className="wrap py-6">
      {/* Trip summary head */}
      <div className="mcard mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-h2">
            <BusIcon className="h-5 w-5 shrink-0 text-honey-600" />
            <span>
              {cityDisplay(params.from)} → {cityDisplay(params.to)}
            </span>
          </h1>
          <p className="muted mt-1 text-small">
            <span className="num">{prettyDate(params.date)}</span> ·{" "}
            <span className="num">{params.passengers}</span> passenger{params.passengers > 1 ? "s" : ""} · live seat counts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-44">
            <Select
              aria-label="Sort results by"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="departure">Departure time</option>
              <option value="price">Price (low → high)</option>
              <option value="duration">Duration (fastest)</option>
              <option value="rating">Operator rating</option>
            </Select>
          </div>
          <Link href="/">
            <Button variant="out" size="sm">Modify search</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="mcard h-fit p-4 lg:sticky lg:top-20" aria-label="Filters">
          <p className="flex items-center gap-1.5 text-h4">
            <SlidersHorizontal className="h-4 w-4 text-ink-faint" /> Filters
          </p>
          <div className="mt-4 space-y-4">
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
              icon={<Search className="h-6 w-6" />}
              title="No buses match your filters"
              description="Try clearing a filter or searching a nearby date. Trains or carpools might cover this route too."
              action={<Link href={`/search/train?from=${params.from}&to=${params.to}&date=${params.date}`}><Button variant="out" size="sm">Check trains instead</Button></Link>}
            />
          )}

          {buses.map((bus) => (
            <article key={bus.id} className="mcard p-4 transition-shadow hover:shadow-lift sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-h4">{bus.operator.name}</h2>
                    <Badge>{bus.busClass.replaceAll("_", " ")}</Badge>
                    {bus.liveTracking && <Badge variant="info">Live tracking</Badge>}
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-small text-ink-soft">
                    <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                    <span className="num">{bus.operator.rating}</span>
                    <span className="text-ink-faint">
                      (<span className="num">{bus.operator.ratingCount.toLocaleString("en-IN")}</span> ratings)
                    </span>
                  </p>
                  <div className="mt-4 flex items-center gap-3 sm:gap-6">
                    <div className="min-w-16">
                      <p className="num text-h3 leading-none">{prettyTime(bus.departureTime)}</p>
                      <p className="muted mt-1 truncate text-small">{cityDisplay(bus.from)}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <span className="num rounded-pill bg-stone-chip px-2.5 py-1 text-tiny font-semibold text-ink-soft">
                        {durationLabel(bus.durationMinutes)}
                      </span>
                      <div className="mt-1.5 h-px w-full max-w-32 border-t-2 border-dotted border-stone-dark" aria-hidden />
                    </div>
                    <div className="min-w-16 text-right">
                      <p className="num text-h3 leading-none">{prettyTime(bus.arrivalTime)}</p>
                      <p className="muted mt-1 truncate text-small">{cityDisplay(bus.to)}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {bus.amenities.slice(0, 3).map((a) => (
                      <Badge key={a}>
                        <Wifi className="h-3 w-3" /> {a}
                      </Badge>
                    ))}
                    <Badge variant={bus.seatsAvailable > 8 ? "success" : bus.seatsAvailable > 0 ? "warning" : "error"}>
                      <Users className="h-3 w-3" /> <span className="num">{bus.seatsAvailable}</span> left
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-stone-line pt-3 sm:w-40 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="text-right">
                    <p className="num text-h3">{inr(bus.fare)}</p>
                    <p className="muted mt-0.5 text-tiny">per seat</p>
                  </div>
                  <Link href={`/travel/bus/${bus.id}?date=${params.date}&passengers=${params.passengers}`}>
                    <Button variant="pri" size="sm" className="sm:w-32">Select seats</Button>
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
