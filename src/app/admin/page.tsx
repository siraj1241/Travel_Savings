"use client";

import { useQuery } from "@tanstack/react-query";
import { Users, Ticket, IndianRupee, Car, Bell, Undo2, LifeBuoy, Bot } from "lucide-react";
import { api } from "@/lib/api-client";
import type { PayoutSummary } from "@/types";
import { inr } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { clsx } from "clsx";

interface Analytics {
  totals: {
    totalUsers: number;
    totalBookings: number;
    totalRevenue: number;
    activeRides: number;
    pendingBookings: number;
    refundTotal: number;
    openComplaints: number;
    chatMessages: number;
  };
  byMode: Record<string, { bookings: number; revenue: number }>;
  months: { label: string; revenue: number; bookings: number }[];
}

export default function AdminAnalyticsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: () => api.get<Analytics>("/admin/analytics"),
  });

  if (isError) return <ErrorState message="Could not load analytics." onRetry={() => refetch()} />;
  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-card bg-stone-chip/70" aria-busy />;
  }

  const t = data.totals;
  const cards = [
    { label: "Total users", value: t.totalUsers.toLocaleString("en-IN"), icon: Users, accent: "bg-honey-100 text-honey-700" },
    { label: "Total bookings", value: t.totalBookings.toLocaleString("en-IN"), icon: Ticket, accent: "bg-meel-emeraldSoft text-meel-emerald" },
    { label: "Total revenue", value: inr(t.totalRevenue), icon: IndianRupee, accent: "bg-meel-violetSoft text-meel-violet" },
    { label: "Active rides", value: t.activeRides.toLocaleString("en-IN"), icon: Car, accent: "bg-meel-skySoft text-meel-sky" },
    { label: "Pending bookings", value: t.pendingBookings.toLocaleString("en-IN"), icon: Bell, accent: "bg-honey-100 text-honey-700" },
    { label: "Refunds paid", value: inr(t.refundTotal), icon: Undo2, accent: "bg-meel-roseSoft text-meel-rose" },
    { label: "Open complaints", value: t.openComplaints.toLocaleString("en-IN"), icon: LifeBuoy, accent: "bg-meel-emeraldSoft text-[#0b6b4f]" },
    { label: "AI messages", value: t.chatMessages.toLocaleString("en-IN"), icon: Bot, accent: "bg-stone-chip text-ink-soft" },
  ];

  const maxRevenue = Math.max(...data.months.map((m) => m.revenue), 1);
  const modes = [
    { key: "BUS", label: "Bus", color: "bg-honey-400" },
    { key: "TRAIN", label: "Train", color: "bg-meel-emerald" },
    { key: "FLIGHT", label: "Flight", color: "bg-meel-sky" },
    { key: "RIDE", label: "Carpool", color: "bg-meel-violet" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-h2">Platform analytics</h1>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="flex items-center gap-3.5">
            <span className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-field", c.accent)}>
              <c.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="num truncate text-h3">{c.value}</p>
              <p className="text-tiny text-ink-faint">{c.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Revenue trend */}
        <Card>
          <CardHeader title="Revenue trend" subtitle="Paid bookings, last 6 months" />
          <div className="flex h-48 items-end justify-between gap-3 pt-4" role="img" aria-label="Bar chart of monthly revenue">
            {data.months.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-field bg-gradient-to-t from-honey-500 to-honey-300 transition-all"
                    style={{ height: `${Math.max((m.revenue / maxRevenue) * 100, 4)}%` }}
                    title={`${m.label}: ${inr(m.revenue)} (${m.bookings} bookings)`}
                  />
                </div>
                <span className="num text-tiny font-semibold text-ink-faint">{m.label}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Revenue by mode */}
        <Card>
          <CardHeader title="Revenue by mode" subtitle="Where the platform earns" />
          <div className="space-y-4">
            {modes.map((m) => {
              const revenue = data.byMode[m.key]?.revenue ?? 0;
              const bookings = data.byMode[m.key]?.bookings ?? 0;
              const pct = t.totalRevenue > 0 ? Math.round((revenue / t.totalRevenue) * 100) : 0;
              return (
                <div key={m.key}>
                  <div className="flex items-center justify-between text-small">
                    <span className="font-bold text-ink">{m.label} <span className="num font-normal text-ink-faint">· {bookings} bookings</span></span>
                    <span className="num font-bold text-ink">{inr(revenue)}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-pill bg-stone-chip">
                    <div className={clsx("h-full rounded-full transition-all", m.color)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-5 rounded-field bg-paper-deep p-3 text-tiny leading-relaxed text-ink-soft">
            AI chatbot monitoring: {t.chatMessages.toLocaleString("en-IN")} messages served. The assistant quotes live inventory only —
            usage per session is tracked in the chat module.
          </p>
        </Card>
      </div>
    </div>
  );
}
