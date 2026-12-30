"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, CalendarDays, Users, Phone, Mail, Ticket, Home, LayoutDashboard } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Booking } from "@/types";
import { inr, prettyDate, prettyTime, modeLabel } from "@/lib/format";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";

function SuccessInner() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["booking-success", ref],
    queryFn: () => api.get<{ booking: Booking }>(`/bookings/${ref}`),
  });

  const booking = data?.booking;

  return (
    <div className="container-app max-w-2xl py-8">
      {isLoading || !booking ? (
        <Skeleton className="h-96" />
      ) : isError ? (
        <ErrorState message="Booking not found." />
      ) : (
        <>
          <div className="mb-6 text-center animate-fade-up">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              {booking.status === "CONFIRMED" ? "Booking confirmed 🎉" : booking.status === "PENDING" ? "Request pending ⏳" : "Booking updated"}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {booking.status === "CONFIRMED"
                ? "Your e-ticket is ready — we've also sent it to your email."
                : booking.mode === "RIDE"
                  ? "The driver reviews your request. Track it from My Bookings."
                  : "Complete payment to lock this booking."}
            </p>
          </div>

          {/* Ticket card */}
          <Card className="relative overflow-hidden !p-0">
            <div className="flex items-center justify-between bg-brand-600 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Ticket className="h-5 w-5" />
                <p className="font-bold">TravelSaver e-Ticket</p>
              </div>
              <p className="font-mono text-sm font-extrabold tracking-wider">{booking.ref}</p>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field icon={<Ticket className="h-4 w-4" />} label="Type" value={modeLabel(booking.mode)} />
              <Field icon={<Ticket className="h-4 w-4" />} label="Service" value={booking.title} />
              <div className="sm:col-span-2 flex items-center gap-4 rounded-xl bg-slate-50 p-3.5">
                <div>
                  <p className="text-lg font-extrabold text-slate-900">{prettyTime(booking.departureTime)}</p>
                  <p className="text-xs text-slate-400">{booking.from}</p>
                </div>
                <div className="mx-2 flex-1 border-t-2 border-dashed border-slate-300" aria-hidden />
                <div className="text-right">
                  <p className="text-lg font-extrabold text-slate-900">{prettyTime(booking.arrivalTime)}</p>
                  <p className="text-xs text-slate-400">{booking.to}</p>
                </div>
              </div>
              <Field icon={<CalendarDays className="h-4 w-4" />} label="Travel date" value={prettyDate(booking.travelDate)} />
              <Field icon={<Users className="h-4 w-4" />} label="Passengers" value={booking.passengers.map((p) => p.name).join(", ")} />
              {booking.seatNumbers.length > 0 && (
                <Field icon={<Ticket className="h-4 w-4" />} label="Seats / coach" value={booking.seatNumbers.join(", ")} />
              )}
              <div>
                <p className="label flex items-center gap-1.5">Status</p>
                <div className="flex gap-2">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>
              <div className="sm:col-span-2 border-t border-slate-100 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-slate-700">Total paid</span>
                  <span className="text-xl font-extrabold text-slate-900">{inr(booking.amount)}</span>
                </div>
                {booking.cancelUntil && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Free window &amp; tiered charges per policy — cancel from My Bookings any time before {prettyTime(booking.departureTime)} on the travel date.
                  </p>
                )}
              </div>
            </div>

            {/* Perforated edge */}
            <div className="flex justify-between px-5" aria-hidden>
              <span className="h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full bg-slate-100" />
              <span className="h-4 w-4 translate-x-1/2 translate-y-1/2 rounded-full bg-slate-100" />
            </div>
          </Card>

          {/* Support strip */}
          <div className="mt-4 flex items-center justify-center gap-5 text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> 24×7: +91 80-4000-1234</span>
            <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> care@travelsaver.example</span>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link href="/dashboard/bookings"><Button variant="secondary">My bookings</Button></Link>
            <Link href="/dashboard"><Button variant="outline"><LayoutDashboard className="h-4 w-4" /> Dashboard</Button></Link>
            <Link href="/"><Button><Home className="h-4 w-4" /> Book another trip</Button></Link>
          </div>
        </>
      )}
    </div>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="label flex items-center gap-1.5">{icon} {label}</p>
      <p className="text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense>
      <SuccessInner />
    </Suspense>
  );
}
