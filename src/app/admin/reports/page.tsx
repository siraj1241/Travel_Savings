"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { inr } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { Bus, TrainFront, Plane, Car, TrendingUp, Percent } from "lucide-react";
import { clsx } from "clsx";

interface Reports {
  modeRevenue: Record<string, number>;
  modeCount: Record<string, number>;
  cancellationRate: number;
  avgTicketValue: number;
  topRoutes: { route: string; count: number }[];
}

export default function AdminReportsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: () => api.get<Reports>("/admin/reports"),
  });

  if (isError) return <ErrorState message="Could not load reports." onRetry={() => refetch()} />;
  if (isLoading || !data) return <div className="h-64 animate-pulse rounded-card bg-stone-chip/70" aria-busy />;

  const MODES = [
    { key: "BUS", label: "Bus", icon: Bus, color: "text-honey-700 bg-honey-100" },
    { key: "TRAIN", label: "Train", icon: TrainFront, color: "text-meel-emerald bg-meel-emeraldSoft" },
    { key: "FLIGHT", label: "Flight", icon: Plane, color: "text-meel-violet bg-meel-violetSoft" },
    { key: "RIDE", label: "Carpool", icon: Car, color: "text-meel-sky bg-meel-skySoft" },
  ];
  const totalRevenue = Object.values(data.modeRevenue).reduce((s, v) => s + v, 0);
  const totalBookings = Object.values(data.modeCount).reduce((s, v) => s + v, 0);
  const maxRoute = Math.max(...data.topRoutes.map((r) => r.count), 1);

  return (
    <div className="space-y-6">
      <h1 className="text-h2">Reports</h1>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-meel-emeraldSoft text-meel-emerald"><TrendingUp className="h-5 w-5" /></span>
          <div><p className="text-lg num font-bold text-ink">{inr(totalRevenue)}</p><p className="text-tiny text-ink-faint">Revenue (paid)</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-honey-100 text-honey-700"><Bus className="h-5 w-5" /></span>
          <div><p className="text-lg num font-bold text-ink">{totalBookings}</p><p className="text-tiny text-ink-faint">Bookings</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-honey-100 text-honey-700"><Percent className="h-5 w-5" /></span>
          <div><p className="text-lg num font-bold text-ink">{data.cancellationRate}%</p><p className="text-tiny text-ink-faint">Cancellation rate</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-meel-violetSoft text-meel-violet"><Plane className="h-5 w-5" /></span>
          <div><p className="text-lg num font-bold text-ink">{inr(data.avgTicketValue)}</p><p className="text-tiny text-ink-faint">Avg ticket value</p></div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Bookings by mode" subtitle="Completed + paid" />
          <div className="space-y-3">
            {MODES.map((m) => {
              const count = data.modeCount[m.key] ?? 0;
              const pct = totalBookings ? Math.round((count / totalBookings) * 100) : 0;
              return (
                <div key={m.key} className="flex items-center gap-3">
                  <span className={clsx("flex h-9 w-9 items-center justify-center rounded-lg", m.color)}><m.icon className="h-4 w-4" /></span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-ink-soft">{m.label}</span>
                      <span className="text-ink-soft">{count} · {inr(data.modeRevenue[m.key] ?? 0)}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-pill bg-stone-chip">
                      <div className="h-full rounded-pill bg-honey-400 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Top routes" subtitle="Highest booking volume" />
          <div className="space-y-2.5">
            {data.topRoutes.length === 0 && <p className="text-sm text-ink-faint">No bookings yet.</p>}
            {data.topRoutes.map((r) => (
              <div key={r.route} className="flex items-center justify-between rounded-field border border-stone-line px-3.5 py-2.5">
                <p className="text-body font-semibold text-ink-soft">{r.route}</p>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-pill bg-stone-chip">
                    <div className="h-full rounded-full bg-accent-500" style={{ width: `${(r.count / maxRoute) * 100}%` }} />
                  </div>
                  <span className="num text-small font-bold text-ink">{r.count}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
