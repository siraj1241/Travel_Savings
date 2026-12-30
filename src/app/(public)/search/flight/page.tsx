"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plane, Briefcase, SlidersHorizontal, ArrowLeftRight, Search } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { FlightSchedule, PaginationMeta } from "@/types";
import { inr, durationLabel, prettyTime, prettyDate, cityDisplay } from "@/lib/format";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function FlightSearchInner() {
  const sp = useSearchParams();
  const params = {
    from: sp.get("from") ?? "Bangalore",
    to: sp.get("to") ?? "Delhi",
    departDate: sp.get("departDate") ?? new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    returnDate: sp.get("returnDate") ?? "",
    trip: (sp.get("trip") as "oneway" | "roundtrip") ?? "oneway",
    cabin: (sp.get("cabin") as "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS") ?? "ECONOMY",
    passengers: Number(sp.get("passengers") ?? 1),
  };
  const [filters, setFilters] = useState({ sort: "price", stops: "all", airline: "", maxPrice: "" });
  const [page, setPage] = useState(1);

  const query = qs({
    ...params,
    returnDate: params.trip === "roundtrip" ? params.returnDate : undefined,
    sort: filters.sort,
    stops: filters.stops,
    airline: filters.airline || undefined,
    maxPrice: filters.maxPrice || undefined,
    page,
    limit: 10,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["flight-search", query],
    queryFn: () => api.get<{ departures: { items: FlightSchedule[]; meta: PaginationMeta }; returns: { items: FlightSchedule[]; meta: PaginationMeta } | null }>(`/flights/search${query}`),
  });

  const flights = data?.departures.items ?? [];
  const meta = data?.departures.meta ?? null;
  const airlines = [...new Set(flights.map((f) => f.airline))];

  return (
    <div className="wrap py-6">
      {/* Trip summary head */}
      <div className="mcard mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-h2">
            <Plane className="h-5 w-5 shrink-0 text-honey-600" />
            <span>
              {cityDisplay(params.from)} <ArrowLeftRight className="h-4 w-4 shrink-0 text-ink-faint" /> {cityDisplay(params.to)}
            </span>
          </h1>
          <p className="muted mt-1 text-small">
            <span className="num">{prettyDate(params.departDate)}</span> ·{" "}
            {params.trip === "roundtrip" ? <>Return <span className="num">{prettyDate(params.returnDate)}</span> · </> : ""}
            <span className="num">1</span> traveller · {params.cabin.toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-44">
            <Select
              aria-label="Sort results by"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="price">Price (low → high)</option>
              <option value="departure">Departure time</option>
              <option value="duration">Duration (fastest)</option>
              <option value="arrival">Arrival time</option>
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
            <Select label="Stops" value={filters.stops} onChange={(e) => setFilters({ ...filters, stops: e.target.value })}>
              <option value="all">Any</option>
              <option value="nonstop">Non-stop only</option>
              <option value="one">1 stop max</option>
            </Select>
            {airlines.length > 1 && (
              <Select label="Airline" value={filters.airline} onChange={(e) => setFilters({ ...filters, airline: e.target.value })}>
                <option value="">All airlines</option>
                {airlines.map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            )}
            <Input
              label="Max fare (₹)"
              type="number"
              placeholder="e.g. 6000"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
        </aside>

        {/* Results */}
        <section className="space-y-3.5" aria-label="Flight results">
          {isLoading && [1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}
          {isError && <ErrorState message="We couldn't load flights right now." onRetry={() => refetch()} />}
          {!isLoading && !isError && flights.length === 0 && (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No flights match your filters"
              description="Try widening the price range or removing the airline filter."
            />
          )}
          {flights.map((f) => {
            const fare = f.fare[params.cabin] ?? f.fare.ECONOMY;
            return (
              <article key={f.id} className="mcard p-4 transition-shadow hover:shadow-lift sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-honey-100 text-tiny font-extrabold text-honey-700">
                        {f.airlineCode}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-h4">{f.airline}</h2>
                        <p className="mt-0.5 text-small text-ink-faint"><span className="num">{f.flightNumber}</span></p>
                      </div>
                      <Badge variant={f.stops === 0 ? "success" : "neutral"}>
                        {f.stops === 0 ? "Non-stop" : `${f.stops} stop`}{f.via ? ` via ${f.via}` : ""}
                      </Badge>
                    </div>
                    <div className="mt-4 flex items-center gap-3 sm:gap-6">
                      <div className="min-w-20">
                        <p className="num text-h3 leading-none">{prettyTime(f.departureTime)}</p>
                        <p className="muted mt-1 truncate text-small"><span className="num">{f.fromCode}</span> · {cityDisplay(f.from)}</p>
                      </div>
                      <div className="flex flex-1 flex-col items-center">
                        <span className="num rounded-pill bg-stone-chip px-2.5 py-1 text-tiny font-semibold text-ink-soft">
                          {durationLabel(f.durationMinutes)}
                        </span>
                        <div className="mt-1.5 h-px w-full max-w-32 border-t-2 border-dotted border-stone-dark" aria-hidden />
                      </div>
                      <div className="min-w-20 text-right">
                        <p className="num text-h3 leading-none">{prettyTime(f.arrivalTime)}</p>
                        <p className="muted mt-1 truncate text-small"><span className="num">{f.toCode}</span> · {cityDisplay(f.to)}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      <Badge><Briefcase className="h-3 w-3" /> Cabin {f.baggage.cabin} · Check-in {f.baggage.checkIn}</Badge>
                      {fare.seatsLeft <= 6 && <Badge variant="warning">Only <span className="num">{fare.seatsLeft}</span> left</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-stone-line pt-3 sm:w-44 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="text-right">
                      <p className="num text-h3">{inr(fare.total)}</p>
                      <p className="muted mt-0.5 text-tiny">
                        {params.cabin.toLowerCase()} · base <span className="num">₹{fare.base}</span> + taxes{" "}
                        <span className="num">₹{fare.taxes}</span>
                      </p>
                    </div>
                    <Link href={`/travel/flight/${f.id}?date=${params.departDate}&cabin=${params.cabin}&passengers=${params.passengers}`}>
                      <Button variant="pri" size="sm" className="sm:w-32">Select</Button>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
          <Pagination meta={meta} onPage={setPage} />
        </section>
      </div>
    </div>
  );
}

export default function FlightSearchPage() {
  return (
    <Suspense>
      <FlightSearchInner />
    </Suspense>
  );
}
