"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Car, Star, Users, BadgeCheck, Zap, SlidersHorizontal, ArrowRight, Search } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { Ride } from "@/types";
import { inr, prettyDate, prettyTime, durationLabel, cityDisplay } from "@/lib/format";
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
    <div className="wrap py-6">
      {/* Trip summary head */}
      <div className="mcard mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-h2">
            <Car className="h-5 w-5 shrink-0 text-honey-600" />
            <span>
              {cityDisplay(params.from)} → {cityDisplay(params.to)}
            </span>
          </h1>
          <p className="muted mt-1 text-small">
            <span className="num">{prettyDate(params.date)}</span> ·{" "}
            <span className="num">{params.seats}</span> seat{params.seats > 1 ? "s" : ""} needed · verified drivers, zero
            commission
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
              <option value="rating">Driver rating</option>
              <option value="duration">Fastest</option>
            </Select>
          </div>
          <Link href="/">
            <Button variant="out" size="sm">Modify search</Button>
          </Link>
          <Link href="/rides/publish">
            <Button variant="pri" size="sm"><Car className="h-4 w-4" /> Publish your ride</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="mcard h-fit p-4 lg:sticky lg:top-20" aria-label="Ride filters">
          <p className="flex items-center gap-1.5 text-h4">
            <SlidersHorizontal className="h-4 w-4 text-ink-faint" /> Filters
          </p>
          <div className="mt-4 space-y-4">
            <Input
              label="Max price / seat (₹)"
              type="number"
              placeholder="e.g. 600"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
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
            <label className="flex items-center gap-2.5 rounded-field bg-honey-50 p-3 text-small font-semibold text-honey-900">
              <input
                type="checkbox"
                checked={filters.instantOnly === "true"}
                onChange={(e) => setFilters({ ...filters, instantOnly: e.target.checked ? "true" : "false" })}
                className="h-4 w-4 accent-honey-600"
              />
              <Zap className="h-3.5 w-3.5" /> Instant booking only
            </label>
          </div>
        </aside>

        {/* Results */}
        <section className="space-y-3.5" aria-label="Ride results">
          {isLoading && [1, 2, 3].map((i) => <CardSkeleton key={i} />)}
          {isError && <ErrorState message="We couldn't load rides right now." onRetry={() => refetch()} />}
          {!isLoading && !isError && rides.length === 0 && (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No rides on this route yet"
              description="Be the first to publish this ride and let passengers find you — it takes 2 minutes."
              action={<Link href="/rides/publish"><Button variant="pri" size="sm">Publish a ride</Button></Link>}
            />
          )}
          {rides.map((r) => (
            <article key={r.id} className="mcard p-4 transition-shadow hover:shadow-lift sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.driver.name} src={r.driver.avatarUrl} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-h4">
                        {r.driver.name}
                        {r.driver.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-meel-emerald" aria-label="Verified driver" />}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-small text-ink-soft">
                        <Star className="h-3 w-3 fill-honey-400 text-honey-400" />
                        <span className="num">{r.driver.rating}</span>
                        <span className="text-ink-faint">
                          (<span className="num">{r.driver.ratingCount}</span>) ·{" "}
                          <span className="num">{r.driver.ridesCompleted}</span> rides
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="min-w-16">
                      <p className="num text-h3 leading-none">{prettyTime(r.departureTime)}</p>
                      <p className="muted mt-1 max-w-24 truncate text-small">{cityDisplay(r.stops[0]?.name ?? r.from)}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <span className="num rounded-pill bg-stone-chip px-2.5 py-1 text-tiny font-semibold text-ink-soft">
                        {durationLabel(r.durationMinutes)} · {r.distanceKm} km
                      </span>
                      <div className="mt-1.5 h-px w-full max-w-32 border-t-2 border-dotted border-stone-dark" aria-hidden />
                    </div>
                    <div className="min-w-16 text-right">
                      <p className="num text-h3 leading-none">{prettyTime(r.arrivalTime)}</p>
                      <p className="muted mt-1 max-w-24 truncate text-small">{cityDisplay(r.stops[r.stops.length - 1]?.name ?? r.to)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-small text-ink-soft">
                    {r.vehicle.make} {r.vehicle.model} · {r.vehicle.color}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge variant={r.seatsAvailable > 2 ? "success" : "warning"}>
                      <Users className="h-3 w-3" /> <span className="num">{r.seatsAvailable} of {r.seatsTotal}</span> free
                    </Badge>
                    {r.instantBooking && <Badge variant="info"><Zap className="h-3 w-3" /> Instant booking</Badge>}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-stone-line pt-3 sm:w-40 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <div className="text-right">
                    <p className="num text-h3">{inr(r.pricePerSeat)}</p>
                    <p className="muted mt-0.5 text-tiny">
                      per seat · <span className="num">0%</span> commission
                    </p>
                  </div>
                  <Link href={`/travel/ride/${r.id}?date=${r.date}&seats=${params.seats}`}>
                    <Button variant="pri" size="sm" className="sm:w-32">
                      Request seats <ArrowRight className="h-3.5 w-3.5" />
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
