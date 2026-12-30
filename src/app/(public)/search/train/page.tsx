"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { TrainFront, Info, UtensilsCrossed, Search } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { TrainSchedule } from "@/types";
import { durationLabel, prettyTime, prettyDate, cityDisplay } from "@/lib/format";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { StatusBadge, Badge } from "@/components/ui/badge";

const SORT_OPTIONS = [
  { value: "departure", label: "Departure" },
  { value: "duration", label: "Fastest" },
  { value: "price", label: "Cheapest" },
  { value: "ontime", label: "On-time" },
] as const;

function TrainSearchInner() {
  const sp = useSearchParams();
  const params = {
    from: sp.get("from") ?? "Bangalore",
    to: sp.get("to") ?? "Chennai",
    date: sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    classCode: sp.get("class") ?? "ALL",
    passengers: Number(sp.get("passengers") ?? 1),
  };
  const [sort, setSort] = useState("departure");

  const query = qs({ ...params, class: params.classCode, sort, page: 1, limit: 10 });
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["train-search", query],
    queryFn: () => api.getWithMeta<TrainSchedule[]>(`/trains/search${query}`),
  });

  const trains = data?.data ?? [];

  return (
    <div className="wrap py-6">
      {/* Trip summary head */}
      <div className="mcard mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-h2">
            <TrainFront className="h-5 w-5 shrink-0 text-honey-600" />
            <span>
              {cityDisplay(params.from)} → {cityDisplay(params.to)}
            </span>
          </h1>
          <p className="muted mt-1 text-small">
            <span className="num">{prettyDate(params.date)}</span> ·{" "}
            <span className="num">{params.passengers}</span> passenger{params.passengers > 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1 rounded-pill bg-stone-chip p-1" role="group" aria-label="Sort results by">
            {SORT_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setSort(o.value)}
                aria-pressed={sort === o.value}
                className={`rounded-pill px-3.5 py-1.5 text-small font-semibold transition-colors ${
                  sort === o.value ? "bg-paper-card text-ink shadow-card" : "text-ink-soft hover:text-ink"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <Link href="/">
            <Button variant="out" size="sm">Modify search</Button>
          </Link>
        </div>
      </div>

      {/* Indicative-data notice — required honesty for train availability */}
      <div className="mb-5 flex items-start gap-2.5 rounded-field border border-honey-200 bg-honey-50 p-3.5 text-small leading-relaxed text-honey-900" role="note">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-honey-600" />
        <p>
          <strong>Availability is indicative.</strong> Live seats and fares mirror the railway provider&apos;s feed; your ticket
          is only confirmed at charting. We never show made-up confirmation statuses.
        </p>
      </div>

      <section className="space-y-3.5" aria-label="Train results">
        {isLoading && [1, 2, 3].map((i) => <CardSkeleton key={i} />)}
        {isError && <ErrorState message="We couldn't load trains right now." onRetry={() => refetch()} />}
        {!isLoading && !isError && trains.length === 0 && (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No trains for this date"
            description="This route may not have trains on the selected weekday. Try another date or check buses."
          />
        )}
        {trains.map((t) => {
          const cheapest = t.classes.reduce((m, c) => (c.fare < m.fare ? c : m), t.classes[0]);
          return (
            <article key={t.id} className="mcard p-4 transition-shadow hover:shadow-lift sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-h4">{t.name}</h2>
                    <Badge className="num">#{t.number}</Badge>
                    {t.pantry && <Badge><UtensilsCrossed className="h-3 w-3" /> Pantry</Badge>}
                    <Badge variant="success"><span className="num">{t.onTimeRating}%</span> on-time</Badge>
                  </div>
                  <div className="mt-4 flex items-center gap-3 sm:gap-6">
                    <div className="min-w-20">
                      <p className="num text-h3 leading-none">{prettyTime(t.departureTime)}</p>
                      <p className="muted mt-1 truncate text-small"><span className="num">{t.fromCode}</span> · {cityDisplay(t.from)}</p>
                    </div>
                    <div className="flex flex-1 flex-col items-center">
                      <span className="num rounded-pill bg-stone-chip px-2.5 py-1 text-tiny font-semibold text-ink-soft">
                        {durationLabel(t.durationMinutes)}
                        {t.distanceKm ? ` · ${t.distanceKm} km` : ""}
                      </span>
                      <div className="mt-1.5 h-px w-full max-w-32 border-t-2 border-dotted border-stone-dark" aria-hidden />
                    </div>
                    <div className="min-w-20 text-right">
                      <p className="num text-h3 leading-none">{prettyTime(t.arrivalTime)}</p>
                      <p className="muted mt-1 truncate text-small"><span className="num">{t.toCode}</span> · {cityDisplay(t.to)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 text-tiny text-ink-faint">
                    Runs: {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].filter((_, i) => t.daysRunning.includes(i)).join(" ")}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 lg:max-w-56">
                  {t.classes.map((c) => (
                    <div
                      key={c.code}
                      className={`flex min-w-24 items-center justify-between gap-2 rounded-field border px-2.5 py-1.5 text-small ${
                        c.availability === "NOT_AVAILABLE" ? "border-stone-line bg-stone-chip/60 opacity-70" : "border-stone-line"
                      }`}
                    >
                      <span className="num font-bold">{c.code}</span>
                      <span className="num text-ink-soft">₹{c.fare}</span>
                      <StatusBadge status={c.availability} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-line pt-3">
                <p className="muted text-small">
                  from <span className="num font-bold text-ink">₹{cheapest.fare}</span> · indicative until charting
                </p>
                <Link href={`/travel/train/${t.id}?date=${params.date}&class=${params.classCode}&passengers=${params.passengers}`}>
                  <Button variant="pri" size="sm">Check classes</Button>
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default function TrainSearchPage() {
  return (
    <Suspense>
      <TrainSearchInner />
    </Suspense>
  );
}
