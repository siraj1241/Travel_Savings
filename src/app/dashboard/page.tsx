"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Ticket, Car, Wallet, Bell, Bus, TrainFront, Plane, ArrowRight, Sparkles } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Booking } from "@/types";
import { inr, prettyDate, timeAgo, modeLabel, cityDisplay } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton } from "@/components/ui/states";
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
    { label: "Upcoming trips", value: String(upcoming.length), icon: Ticket, href: "/dashboard/bookings", accent: "bg-honey-100 text-honey-700" },
    { label: "Completed journeys", value: String(completed.length), icon: Car, href: "/dashboard/bookings", accent: "bg-meel-emeraldSoft text-meel-emerald" },
    { label: "Total spent", value: inr(totalSpent), icon: Wallet, href: "/dashboard/payments", accent: "bg-honey-100 text-honey-700" },
    { label: "Pending requests", value: String(pendingRequests), icon: Bell, href: "/dashboard/published-rides", accent: "bg-meel-roseSoft text-meel-rose" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h2 text-ink">Hi, {user.name.split(" ")[0]}</h1>
        <p className="muted mt-1 text-body">
          {user.emailVerified && user.phoneVerified
            ? "Your account is fully verified — everything is unlocked."
            : `Verification pending: ${!user.emailVerified ? "email " : ""}${!user.phoneVerified ? "phone" : ""} — finish it from your profile.`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="mcard flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className={clsx("flex h-10 w-10 items-center justify-center rounded-field", s.accent)}>
              <s.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="num truncate text-h2 text-ink sm:text-h1">{s.value}</p>
              <p className="text-tiny leading-tight text-ink-faint">{s.label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent bookings */}
      <Card padded>
        <CardHeader
          title="Recent bookings"
          subtitle="Your latest trips across every travel mode"
          action={
            <Link href="/dashboard/bookings" className="flex items-center gap-1 text-small font-bold text-honey-600 hover:text-honey-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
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
                className="flex items-center gap-3.5 rounded-field border border-stone-line bg-paper-card p-3.5 transition-colors hover:bg-honey-50/60"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-bold text-ink">
                    {cityDisplay(b.from)} <span className="text-ink-faint">→</span> {cityDisplay(b.to)}
                  </p>
                  <p className="mt-0.5 truncate text-small text-ink-soft">
                    {modeLabel(b.mode)} · <span className="num">{prettyDate(b.travelDate)}</span> ·{" "}
                    <span className="num font-bold text-ink">{inr(b.amount)}</span>
                  </p>
                </div>
                <StatusBadge status={b.paymentStatus === "PENDING" && b.status === "PENDING" ? "PENDING" : b.status} />
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Notifications preview */}
        <Card padded>
          <CardHeader
            title="Notifications"
            subtitle={`${notifData?.unread ?? 0} unread`}
            action={
              <Link href="/dashboard/notifications" className="text-small font-bold text-honey-600 hover:text-honey-700">
                View all
              </Link>
            }
          />
          <div className="space-y-2.5">
            {(notifData?.notifications ?? []).slice(0, 3).map((n) => (
              <div key={n.id} className={clsx("rounded-field border border-stone-line p-3", !n.read && "bg-honey-50/60")}>
                <p className="text-body font-semibold text-ink">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-small leading-relaxed text-ink-soft">{n.body}</p>
                <p className="num mt-1 text-tiny text-ink-faint">{timeAgo(n.createdAt)}</p>
              </div>
            ))}
            {(notifData?.notifications ?? []).length === 0 && (
              <p className="py-4 text-center text-body text-ink-faint">Nothing new right now.</p>
            )}
          </div>
        </Card>

        {/* Quick actions */}
        <Card padded>
          <CardHeader title="Quick actions" subtitle="Jump straight into booking" />
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { href: "/search/bus", label: "Book a bus", icon: Bus },
              { href: "/search/train", label: "Book a train", icon: TrainFront },
              { href: "/search/flight", label: "Book a flight", icon: Plane },
              { href: "/rides/publish", label: "Publish a ride", icon: Car },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-center gap-2.5 rounded-field border border-stone-line p-3 text-body font-semibold text-ink-soft transition-colors hover:border-honey-300 hover:bg-honey-50 hover:text-honey-800"
              >
                <a.icon className="h-4 w-4" /> {a.label}
              </Link>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 rounded-field bg-meel-violetSoft p-3 text-small font-medium text-[#5b3bbf]">
            <Sparkles className="h-4 w-4" /> Tip: the AI assistant can compare all four modes for any route.
          </p>
        </Card>
      </div>
    </div>
  );
}
