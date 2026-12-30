"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bus, TrainFront, Plane, Car, Ticket, Ban, ArrowRight } from "lucide-react";
import { api, qs } from "@/lib/api-client";
import type { Booking } from "@/types";
import { inr, prettyDate, prettyTime, modeLabel, cityDisplay } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

const MODES = [
  { id: "ALL", label: "All", icon: Ticket },
  { id: "BUS", label: "Buses", icon: Bus },
  { id: "TRAIN", label: "Trains", icon: TrainFront },
  { id: "FLIGHT", label: "Flights", icon: Plane },
  { id: "RIDE", label: "Carpools", icon: Car },
] as const;

const STATUSES = ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default function MyBookingsPage() {
  const [mode, setMode] = useState<string>("ALL");
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const queryClient = useQueryClient();

  const query = qs({ mode, status, q: q || undefined, page, limit: 8 });
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-bookings", mode, status, q, page],
    queryFn: () => api.getWithMeta<Booking[]>(`/bookings${query}`),
  });

  const cancel = useMutation({
    mutationFn: (ref: string) => api.post<{ refundAmount: number }>(`/bookings/${ref}/cancel`, { reason: "Cancelled by traveller" }),
    onSuccess: (data, ref) => {
      toast.success("Booking cancelled", data.refundAmount > 0 ? `${inr(data.refundAmount)} will be refunded in 5-7 days.` : undefined);
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (err) => {
      toast.error("Could not cancel", err instanceof Error ? err.message : undefined);
      setCancelTarget(null);
    },
  });

  const bookings = data?.data ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h2 text-ink">My bookings</h1>
        <p className="muted mt-1 text-body">Every bus, train, flight and car ride you&apos;ve booked, in one place.</p>
      </div>

      {/* Mode tabs — segmented pills */}
      <div className="flex gap-1 overflow-x-auto rounded-pill bg-stone-chip p-1 scrollbar-thin" role="tablist" aria-label="Travel mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => { setMode(m.id); setPage(1); }}
            className={clsx(
              "flex shrink-0 items-center gap-1.5 rounded-pill px-3.5 py-2 text-small font-bold transition-all",
              mode === m.id ? "bg-paper-card text-ink shadow-card" : "text-ink-soft hover:text-ink",
            )}
          >
            <m.icon className="h-4 w-4" /> {m.label}
          </button>
        ))}
      </div>

      {/* Search + status */}
      <div className="flex flex-wrap items-end gap-3">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search by reference, route…"
          aria-label="Search bookings"
          className="mfield max-w-xs"
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter" className="mfield max-w-40">
          {STATUSES.map((s) => <option key={s} value={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
      </div>

      {isLoading && [1, 2, 3].map((i) => <CardSkeleton key={i} />)}
      {isError && <ErrorState message="Could not load bookings." onRetry={() => refetch()} />}
      {!isLoading && !isError && bookings.length === 0 && (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings here"
          description={`No ${mode === "ALL" ? "" : mode.toLowerCase()} bookings match your filters yet.`}
          action={<Link href="/search/bus"><Button size="sm" variant="out">Search buses</Button></Link>}
        />
      )}

      {bookings.map((b) => {
        const Icon = MODES.find((m) => m.id === b.mode)?.icon ?? Ticket;
        return (
          <Card key={b.ref} padded className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="num text-tiny font-bold text-ink-faint">{b.ref}</p>
                  <StatusBadge status={b.status} />
                  <StatusBadge status={b.paymentStatus} />
                </div>
                <p className="mt-1.5 text-h4 text-ink">
                  {cityDisplay(b.from)} <span className="text-ink-faint">→</span> {cityDisplay(b.to)}{" "}
                  <span className="text-small font-normal text-ink-faint">· {modeLabel(b.mode)}</span>
                </p>
                <p className="muted mt-0.5 truncate text-small">{b.title}</p>
                <p className="num mt-1 text-small text-ink-soft">
                  {prettyDate(b.travelDate)} · {prettyTime(b.departureTime)} · {b.passengers.length} passenger{b.passengers.length > 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
              <p className="num text-h3 text-ink">{inr(b.amount)}</p>
              <div className="flex gap-2">
                {b.status === "PENDING" && b.paymentStatus === "PENDING" ? (
                  <Link href={`/booking/${b.ref}`}><Button size="sm" variant="pri">Complete payment</Button></Link>
                ) : (
                  <Link href={`/booking/${b.ref}/success`}><Button size="sm" variant="out">View ticket <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
                )}
                {["PENDING", "CONFIRMED"].includes(b.status) && (
                  <Button size="sm" variant="danger" onClick={() => setCancelTarget(b)}>
                    <Ban className="h-3.5 w-3.5" /> Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>
        );
      })}

      <Pagination meta={data?.meta ?? null} onPage={setPage} />

      <ConfirmDialog
        open={!!cancelTarget}
        title={`Cancel ${cancelTarget?.ref ?? "booking"}?`}
        description="Tiered charges apply based on departure time: 90% refund 48h+, 75% within 12–48h, 50% within 12h, none inside 2h. Carpool driver-cancellations refund 100%."
        confirmLabel="Cancel booking"
        destructive
        loading={cancel.isPending}
        onConfirm={() => cancelTarget && cancel.mutate(cancelTarget.ref)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
