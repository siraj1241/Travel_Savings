"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Car, Star, Clock, Users, BadgeCheck, Zap, SlidersHorizontal, ArrowRight } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { Ride } from "@/types";
import { inr, prettyDate, prettyTime, durationLabel } from "@/lib/format";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";

function RideSearchInner() {
  const sp = useSearchParams();
  const params = {
    from: sp.get("from") ?? "Bangalore",
    to: sp.get("to") ?? "Chennai",
    date: sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    seats: Number(sp.get("seats") ?? 1),
  };
  const [filters, setFilters] = useState({ sort: "price", maxPrice: "", timeSlot: "any", minRating: "", instantOnly: "false" });
  const [page, setPage] = useState(1);

  const query = qs({
    ...params,
    sort: filters.sort,
    maxPrice: filters.maxPrice || undefined,
    timeSlot: filters.timeSlot,
    minRating: filters.minRating || undefined,
    instantOnly: filters.instantOnly,
    page,
    limit: 10,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["ride-search", query],
    queryFn: () => api.getWithMeta<Ride[]>(`/rides/search${query}`),
  });

  const rides = data?.data ?? [];
  const meta = data?.meta ?? null;

  return (
    <div className="container-app py-6">
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Car className="h-5 w-5 text-accent-500" /> {params.from} → {params.to}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {prettyDate(params.date)} · {params.seats} seat{params.seats > 1 ? "s" : ""} needed · verified drivers, zero commission
          </p>
        </div>
        <Link href="/rides/publish">
          <Button variant="accent" size="sm"><Car className="h-4 w-4" /> Publish your ride</Button>
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="card h-fit p-4 lg:sticky lg:top-20" aria-label="Ride filters">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" /> Filters
          </p>
          <div className="mt-4 space-y-4">
            <Select label="Sort by" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
              <option value="price">Price (low → high)</option>
              <option value="departure">Departure time</option>
              <option value="rating">Driver rating</option>
              <option value="duration">Fastest</option>
            </Select>
            <Input label="Max price / seat (₹)" type="number" placeholder="e.g. 600" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
            <Select label="Departure window" value={filters.timeSlot} onChange={(e) => setFilters({ ...filters, timeSlot: e.target.value })}>
              <option value="any">Any time</option>
              <option value="morning">Morning (6 AM – 12 PM)</option>
              <option value="afternoon">Afternoon (12 – 6 PM)</option>
              <option value="evening">Evening (6 PM – 12 AM)</option>
              <option value="night">Night (12 – 6 AM)</option>
            </Select>
            <Select label="Min driver rating" value={filters.minRating} onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}>
              <option value="">Any rating</option>
              <option value="4">4★ & up</option>
              <option value="4.5">4.5★ & up</option>
            </Select>
            <label className="flex items-center gap-2.5 rounded-xl bg-accent-50 p-3 text-xs font-semibold text-accent-800">
              <input
                type="checkbox"
                checked={filters.instantOnly === "true"}
                onChange={(e) => setFilters({ ...filters, instantOnly: e.target.checked ? "true" : "false" })}
                className="h-4 w-4 accent-accent-600"
              />
              <Zap className="h-3.5 w-3.5" /> Instant booking only
            </label>
          </div>
        </aside>

        <section className="space-y-3.5" aria-label="Ride results">
          {isLoading && [1, 2, 3].map((i) => <CardSkeleton key={i} />)}
          {isError && <ErrorState message="We couldn't load rides right now." onRetry={() => refetch()} />}
          {!isLoading && !isError && rides.length === 0 && (
            <EmptyState
              icon={<Car className="h-6 w-6" />}
              title="No rides on this route yet"
              description="Be the first to publish this ride and let passengers find you — it takes 2 minutes."
              action={<Link href="/rides/publish"><Button variant="accent" size="sm">Publish a ride</Button></Link>}
            />
          )}
          {rides.map((r) => (
            <article key={r.id} className="card p-4 transition-shadow hover:shadow-lifted sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.driver.name} src={r.driver.avatarUrl} />
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        {r.driver.name}
                        {r.driver.verified && <BadgeCheck className="h-4 w-4 text-emerald-500" aria-label="Verified driver" />}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r.driver.rating}
                        <span className="text-slate-400">({r.driver.ratingCount}) · {r.driver.ridesCompleted} rides</span>
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    <div>
                      <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(r.departureTime)}</p>
                      <p className="mt-1 max-w-24 truncate text-[11px] text-slate-400">{r.stops[0]?.name ?? r.from}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <Clock className="h-3 w-3" /> {durationLabel(r.durationMinutes)} · {r.distanceKm} km
                      </p>
                      <div className="mt-1 w-full max-w-32 border-t-2 border-dashed border-slate-200" aria-hidden />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(r.arrivalTime)}</p>
                      <p className="mt-1 max-w-24 truncate text-[11px] text-slate-400">{r.stops[r.stops.length - 1]?.name ?? r.to}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral" className="!bg-slate-50">{r.vehicle.make} {r.vehicle.model}</Badge>
                    <Badge variant="neutral" className="!bg-slate-50">{r.vehicle.color}</Badge>
                    <Badge variant={r.seatsAvailable > 2 ? "success" : "warning"}><Users className="h-3 w-3" /> {r.seatsAvailable} of {r.seatsTotal} free</Badge>
                    {r.instantBooking && <Badge variant="accent"><Zap className="h-3 w-3" /> Instant</Badge>}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:w-40 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="text-right">
                    <p className="text-xl font-extrabold text-slate-900">{inr(r.pricePerSeat)}</p>
                    <p className="text-[11px] text-slate-400">per seat · 0% commission</p>
                  </div>
                  <Link href={`/travel/ride/${r.id}?date=${r.date}&seats=${params.seats}`}>
                    <Button size="sm" variant="accent" className="sm:w-32">
                      View &amp; book <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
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

export default function RideSearchPage() {
  return (
    <Suspense>
      <RideSearchInner />
    </Suspense>
  );
}
