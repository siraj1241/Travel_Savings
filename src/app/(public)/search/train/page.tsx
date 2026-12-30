"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { TrainFront, Clock, Info, UtensilsCrossed, SlidersHorizontal } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { TrainSchedule } from "@/types";
import { durationLabel, prettyTime, prettyDate } from "@/lib/format";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { useState } from "react";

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
    <div className="container-app py-6">
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <TrainFront className="h-5 w-5 text-brand-600" /> {params.from} → {params.to}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{prettyDate(params.date)} · {params.passengers} passenger{params.passengers > 1 ? "s" : ""}</p>
        </div>
        <Link href="/"><Button variant="outline" size="sm">Modify search</Button></Link>
      </div>

      {/* Indicative-data notice — required honesty for train availability */}
      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800" role="note">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Availability is indicative.</strong> Live seats and fares mirror the railway provider&apos;s feed; your ticket
          is only confirmed at charting. We never show made-up confirmation statuses.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="card h-fit p-4 lg:sticky lg:top-20" aria-label="Filters">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" /> Filters
          </p>
          <div className="mt-4">
            <Select label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="departure">Departure time</option>
              <option value="duration">Duration (fastest)</option>
              <option value="price">Cheapest class fare</option>
              <option value="ontime">On-time rating</option>
            </Select>
          </div>
        </aside>

        <section className="space-y-3.5" aria-label="Train results">
          {isLoading && [1, 2, 3].map((i) => <CardSkeleton key={i} />)}
          {isError && <ErrorState message="We couldn't load trains right now." onRetry={() => refetch()} />}
          {!isLoading && !isError && trains.length === 0 && (
            <EmptyState
              icon={<TrainFront className="h-6 w-6" />}
              title="No trains for this date"
              description="This route may not have trains on the selected weekday. Try another date or check buses."
            />
          )}
          {trains.map((t) => {
            const cheapest = t.classes.reduce((m, c) => (c.fare < m.fare ? c : m), t.classes[0]);
            return (
              <article key={t.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-sm font-bold text-slate-900 sm:text-base">{t.name}</h2>
                      <Badge variant="neutral" className="!bg-slate-50">#{t.number}</Badge>
                      {t.pantry && <Badge variant="neutral" className="!bg-slate-50"><UtensilsCrossed className="h-3 w-3 text-slate-400" /> Pantry</Badge>}
                      <Badge variant="info" className="!bg-emerald-50 !text-emerald-700">{t.onTimeRating}% on-time</Badge>
                    </div>
                    <div className="mt-3 flex items-center gap-4 sm:gap-6">
                      <div>
                        <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(t.departureTime)}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{t.fromCode} · {t.from}</p>
                      </div>
                      <div className="flex flex-1 flex-col items-center">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <Clock className="h-3 w-3" /> {durationLabel(t.durationMinutes)}
                        </p>
                        <div className="mt-1 w-full max-w-32 border-t-2 border-dashed border-slate-200" aria-hidden />
                      </div>
                      <div>
                        <p className="text-lg font-extrabold leading-none text-slate-900">{prettyTime(t.arrivalTime)}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{t.toCode} · {t.to}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                      Runs: {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].filter((_, i) => t.daysRunning.includes(i)).join(" ")}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 lg:max-w-56">
                    {t.classes.map((c) => (
                      <div key={c.code} className={`flex min-w-24 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${c.availability === "NOT_AVAILABLE" ? "border-slate-200 bg-slate-50 opacity-70" : "border-slate-200"}`}>
                        <span className="font-bold text-slate-700">{c.code}</span>
                        <span className="text-slate-400">₹{c.fare}</span>
                        <StatusBadge status={c.availability} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-400">from <span className="font-extrabold text-slate-900">{`₹${cheapest.fare}`}</span> · indicative</p>
                  <Link href={`/travel/train/${t.id}?date=${params.date}&class=${params.classCode}&passengers=${params.passengers}`}>
                    <Button size="sm">View classes &amp; book</Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </div>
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
