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
  if (isLoading || !data) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" aria-busy />;

  const MODES = [
    { key: "BUS", label: "Bus", icon: Bus, color: "text-brand-600 bg-brand-50" },
    { key: "TRAIN", label: "Train", icon: TrainFront, color: "text-emerald-600 bg-emerald-50" },
    { key: "FLIGHT", label: "Flight", icon: Plane, color: "text-accent-600 bg-accent-50" },
    { key: "RIDE", label: "Carpool", icon: Car, color: "text-violet-600 bg-violet-50" },
  ];
  const totalRevenue = Object.values(data.modeRevenue).reduce((s, v) => s + v, 0);
  const totalBookings = Object.values(data.modeCount).reduce((s, v) => s + v, 0);
  const maxRoute = Math.max(...data.topRoutes.map((r) => r.count), 1);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Reports</h1>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><TrendingUp className="h-5 w-5" /></span>
          <div><p className="text-lg font-extrabold text-slate-900">{inr(totalRevenue)}</p><p className="text-[11px] text-slate-400">Revenue (paid)</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Bus className="h-5 w-5" /></span>
          <div><p className="text-lg font-extrabold text-slate-900">{totalBookings}</p><p className="text-[11px] text-slate-400">Bookings</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Percent className="h-5 w-5" /></span>
          <div><p className="text-lg font-extrabold text-slate-900">{data.cancellationRate}%</p><p className="text-[11px] text-slate-400">Cancellation rate</p></div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-600"><Plane className="h-5 w-5" /></span>
          <div><p className="text-lg font-extrabold text-slate-900">{inr(data.avgTicketValue)}</p><p className="text-[11px] text-slate-400">Avg ticket value</p></div>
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
                      <span className="font-bold text-slate-700">{m.label}</span>
                      <span className="text-slate-500">{count} · {inr(data.modeRevenue[m.key] ?? 0)}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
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
            {data.topRoutes.length === 0 && <p className="text-sm text-slate-400">No bookings yet.</p>}
            {data.topRoutes.map((r) => (
              <div key={r.route} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5">
                <p className="text-sm font-semibold text-slate-700">{r.route}</p>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-accent-500" style={{ width: `${(r.count / maxRoute) * 100}%` }} />
                  </div>
                  <span className="text-xs font-extrabold text-slate-800">{r.count}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
