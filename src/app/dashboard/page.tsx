"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Ticket, Car, Wallet, Bell, Bus, TrainFront, Plane, ArrowRight, Sparkles } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Booking, PayoutSummary } from "@/types";
import { inr, prettyDate, timeAgo, modeLabel } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { clsx } from "clsx";

const MODE_ICON: Record<string, typeof Bus> = { BUS: Bus, TRAIN: TrainFront, FLIGHT: Plane, RIDE: Car };

export default function DashboardOverview() {
  const user = useAuthStore((s) => s.user)!;

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ["my-bookings", "ALL", 1],
    queryFn: () => api.getWithMeta<Booking[]>("/bookings?limit=5"),
  });
  const { data: ridesData } = useQuery({
    queryKey: ["my-published"],
    queryFn: () => api.get<{ ride: unknown; pendingRequests: number }[]>("/rides"),
  });
  const { data: notifData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<{ notifications: { id: string; title: string; body: string; createdAt: string; read: boolean }[]; unread: number }>("/notifications"),
  });

  const bookings = bookingsData?.data ?? [];
  const upcoming = bookings.filter((b) => ["PENDING", "CONFIRMED"].includes(b.status) && b.travelDate >= new Date().toISOString().slice(0, 10));
  const completed = bookings.filter((b) => b.status === "COMPLETED");
  const totalSpent = bookings.filter((b) => b.paymentStatus === "PAID").reduce((s, b) => s + b.amount, 0);
  const pendingRequests = (ridesData ?? []).reduce((s, r) => s + r.pendingRequests, 0);

  const stats = [
    { label: "Upcoming trips", value: String(upcoming.length), icon: Ticket, href: "/dashboard/bookings", accent: "bg-brand-50 text-brand-600" },
    { label: "Completed journeys", value: String(completed.length), icon: Car, href: "/dashboard/bookings", accent: "bg-emerald-50 text-emerald-600" },
    { label: "Total spent", value: inr(totalSpent), icon: Wallet, href: "/dashboard/payments", accent: "bg-accent-50 text-accent-600" },
    { label: "Pending requests", value: String(pendingRequests), icon: Bell, href: "/dashboard/published-rides", accent: "bg-rose-50 text-rose-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Hi {user.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-sm text-slate-500">
          {user.emailVerified && user.phoneVerified
            ? "Your account is fully verified — everything is unlocked."
            : `Verification pending: ${!user.emailVerified ? "email " : ""}${!user.phoneVerified ? "phone" : ""} — finish it from your profile.`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card flex items-center gap-3.5 p-4 transition-all hover:-translate-y-0.5 hover:shadow-lifted">
            <span className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", s.accent)}>
              <s.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-extrabold text-slate-900">{s.value}</p>
              <p className="text-[11px] leading-tight text-slate-400">{s.label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent bookings */}
      <Card>
        <CardHeader
          title="Recent bookings"
          subtitle="Your latest trips across every travel mode"
          action={<Link href="/dashboard/bookings" className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}
        />
        {isLoading && [1, 2].map((i) => <CardSkeleton key={i} />)}
        {bookings.length === 0 && !isLoading && (
          <EmptyState
            icon={<Ticket className="h-6 w-6" />}
            title="No bookings yet"
            description="Your bus, train, flight and carpool bookings will live here."
            action={<Link href="/"><Button size="sm">Plan your first trip</Button></Link>}
          />
        )}
        <div className="space-y-2.5">
          {bookings.map((b) => {
            const Icon = MODE_ICON[b.mode] ?? Ticket;
            return (
              <Link
                key={b.ref}
                href={b.status === "PENDING" && b.paymentStatus === "PENDING" ? `/booking/${b.ref}` : `/booking/${b.ref}/success`}
                className="flex items-center gap-3.5 rounded-xl border border-slate-100 p-3.5 transition-colors hover:bg-slate-50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-800">{b.from} → {b.to}</p>
                  <p className="text-xs text-slate-400">{modeLabel(b.mode)} · {prettyDate(b.travelDate)} · {inr(b.amount)}</p>
                </div>
                <StatusBadge status={b.paymentStatus === "PENDING" && b.status === "PENDING" ? "PENDING" : b.status} />
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Notifications preview */}
        <Card>
          <CardHeader
            title="Notifications"
            subtitle={`${notifData?.unread ?? 0} unread`}
            action={<Link href="/dashboard/notifications" className="text-xs font-bold text-brand-600 hover:underline">View all</Link>}
          />
          <div className="space-y-2.5">
            {(notifData?.notifications ?? []).slice(0, 3).map((n) => (
              <div key={n.id} className={clsx("rounded-xl border border-slate-100 p-3", !n.read && "bg-brand-50/40")}>
                <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{n.body}</p>
                <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
              </div>
            ))}
            {(notifData?.notifications ?? []).length === 0 && <p className="py-4 text-center text-sm text-slate-400">Nothing new right now.</p>}
          </div>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader title="Quick actions" subtitle="Jump straight into booking" />
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { href: "/search/bus", label: "Book a bus", icon: Bus },
              { href: "/search/train", label: "Book a train", icon: TrainFront },
              { href: "/search/flight", label: "Book a flight", icon: Plane },
              { href: "/rides/publish", label: "Publish a ride", icon: Car },
            ].map((a) => (
              <Link key={a.href} href={a.href} className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-700 transition-all hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700">
                <a.icon className="h-4.5 h-4 w-4" /> {a.label}
              </Link>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 rounded-xl bg-accent-50 p-3 text-xs font-medium text-accent-800">
            <Sparkles className="h-4 w-4" /> Tip: the AI assistant can compare all four modes for any route.
          </p>
        </Card>
      </div>
    </div>
  );
}
