"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plane, Clock, Briefcase, SlidersHorizontal, ArrowLeftRight } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { FlightSchedule, PaginationMeta } from "@/types";
import { inr, durationLabel, prettyTime, prettyDate } from "@/lib/format";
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
    <div className="container-app py-6">
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Plane className="h-5 w-5 text-brand-600" /> {params.from} <ArrowLeftRight className="h-4 w-4 text-slate-400" /> {params.to}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {prettyDate(params.departDate)} · {params.trip === "roundtrip" ? `Return ${prettyDate(params.returnDate)} · ` : ""}1 traveller · {params.cabin.toLowerCase()}
          </p>
        </div>
        <Link href="/"><Button variant="outline" size="sm">Modify search</Button></Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="card h-fit p-4 lg:sticky lg:top-20" aria-label="Filters">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" /> Filters
          </p>
          <div className="mt-4 space-y-4">
            <Select label="Sort by" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
              <option value="price">Price (low → high)</option>
              <option value="departure">Departure time</option>
              <option value="duration">Duration (fastest)</option>
              <option value="arrival">Arrival time</option>
            </Select>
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
            <Input label="Max fare (₹)" type="number" placeholder="e.g. 6000" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
          </div>
        </aside>

        <section className="space-y-3.5" aria-label="Flight results">
          {isLoading && [1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}
          {isError && <ErrorState message="We couldn't load flights right now." onRetry={() => refetch()} />}
          {!isLoading && !isError && flights.length === 0 && (
            <EmptyState
              icon={<Plane className="h-6 w-6" />}
              title="No flights match your filters"
              description="Try widening the price range or removing the airline filter."
            />
          )}
          {flights.map((f) => {
            const fare = f.fare[params.cabin] ?? f.fare.ECONOMY;
            return (
              <article key={f.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-[11px] font-extrabold text-brand-700">{f.airlineCode}</span>
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">{f.airline}</h2>
                        <p className="text-[11px] text-slate-400">{f.flightNumber} · {f.stops === 0 ? "Non-stop" : `${f.stops} stop`}{f.via ? ` via ${f.via}` : ""}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-4 sm:gap-6">
                      <div>
                        <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(f.departureTime)}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{f.fromCode} · {f.from}</p>
                      </div>
                      <div className="flex flex-1 flex-col items-center">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <Clock className="h-3 w-3" /> {durationLabel(f.durationMinutes)}
                        </p>
                        <div className="mt-1 w-full max-w-32 border-t-2 border-dashed border-slate-200" aria-hidden />
                      </div>
                      <div>
                        <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(f.arrivalTime)}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{f.toCode} · {f.to}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="neutral" className="!bg-slate-50"><Briefcase className="h-3 w-3 text-slate-400" /> Cabin {f.baggage.cabin} · Check-in {f.baggage.checkIn}</Badge>
                      {fare.seatsLeft <= 6 && <Badge variant="warning">Only {fare.seatsLeft} left</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:w-44 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="text-right">
                      <p className="text-xl font-extrabold text-slate-900">{inr(fare.total)}</p>
                      <p className="text-[11px] text-slate-400">incl. taxes · {params.cabin.toLowerCase()}</p>
                    </div>
                    <Link href={`/travel/flight/${f.id}?date=${params.departDate}&cabin=${params.cabin}&passengers=${params.passengers}`}>
                      <Button size="sm" className="sm:w-32">Book flight</Button>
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
