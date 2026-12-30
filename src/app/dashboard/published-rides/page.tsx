"use client";

import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Car, Plus, Users, Ban, CheckCircle2, XCircle, Check, ArrowRight } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Ride, RideBooking } from "@/types";
import { inr, prettyDate, prettyTime, timeAgo, cityDisplay } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { useState } from "react";

interface PublishedRide {
  ride: Ride;
  bookings: (RideBooking & { passenger: string })[];
  pendingRequests: number;
}

export default function PublishedRidesPage() {
  const queryClient = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [completeTarget, setCompleteTarget] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-published"],
    queryFn: () => api.get<PublishedRide[]>("/rides"),
  });

  const action = useMutation({
    mutationFn: ({ id, path }: { id: string; path: string }) => api.post(`/rides/${id}/${path}`),
    onSuccess: (_d, vars) => {
      toast.success(
        vars.path === "cancel" ? "Ride cancelled" : vars.path === "complete" ? "Ride marked complete ✅" : "Ride published",
      );
      setCancelTarget(null);
      setCompleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["my-published"] });
    },
    onError: (err) => toast.error("Action failed", err instanceof Error ? err.message : undefined),
  });

  const bookingAction = useMutation({
    mutationFn: ({ bookingId, action: act }: { bookingId: string; action: "accept" | "reject" }) =>
      api.post(`/rides/bookings/${bookingId}`, { action: act }),
    onSuccess: (_d, vars) => {
      toast.success(vars.action === "accept" ? "Request accepted" : "Request rejected");
      queryClient.invalidateQueries({ queryKey: ["my-published"] });
    },
    onError: (err) => toast.error("Action failed", err instanceof Error ? err.message : undefined),
  });

  const rides = data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-h2 text-ink">Published rides</h1>
          <p className="muted mt-1 text-body">Your routes, seats and passenger requests — you keep 100% of the seat price.</p>
        </div>
        <Link href="/rides/publish"><Button size="sm" variant="pri"><Plus className="h-4 w-4" /> Publish new ride</Button></Link>
      </div>

      {isLoading && [1, 2].map((i) => <CardSkeleton key={i} />)}
      {isError && <ErrorState message="Could not load your rides." onRetry={() => refetch()} />}
      {!isLoading && !isError && rides.length === 0 && (
        <EmptyState
          icon={<Car className="h-6 w-6" />}
          title="No rides published yet"
          description="Turn your daily commute or weekend trip into earnings — you keep 100% of the seat price."
          action={<Link href="/rides/publish"><Button size="sm" variant="pri">Publish your first ride</Button></Link>}
        />
      )}

      {rides.map(({ ride, bookings, pendingRequests }) => (
        <Card key={ride.id} padded>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-h4 text-ink">
                {cityDisplay(ride.from)} <span className="text-ink-faint">→</span> {cityDisplay(ride.to)}
              </p>
              <p className="mt-0.5 text-small text-ink-soft">
                <span className="num">{prettyDate(ride.date)}</span> · <span className="num">{prettyTime(ride.departureTime)}</span> ·{" "}
                {ride.vehicle.make} {ride.vehicle.model}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ride.status} />
              <Badge variant="warning" className="num !normal-case">{inr(ride.pricePerSeat)}/seat</Badge>
              {pendingRequests > 0 && (
                <Badge variant="warning" className="!normal-case">
                  <Users className="h-3 w-3" /> <span className="num">{pendingRequests}</span> pending
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-line pt-3">
            {ride.status === "DRAFT" && (
              <Button size="sm" variant="pri" onClick={() => action.mutate({ id: ride.id, path: "publish" })} loading={action.isPending}>
                <Check className="h-3.5 w-3.5" /> Publish now
              </Button>
            )}
            {["DRAFT", "PUBLISHED", "FULL"].includes(ride.status) && (
              <Button size="sm" variant="danger" onClick={() => setCancelTarget(ride.id)}>
                <Ban className="h-3.5 w-3.5" /> Cancel ride
              </Button>
            )}
            {ride.status === "PUBLISHED" && new Date(`${ride.date}T${ride.departureTime}`) < new Date() && (
              <Button size="sm" variant="out" onClick={() => setCompleteTarget(ride.id)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
              </Button>
            )}
            <Link href={`/travel/ride/${ride.id}?date=${ride.date}`}>
              <Button size="sm" variant="out">View listing <ArrowRight className="h-3.5 w-3.5" /></Button>
            </Link>
          </div>

          {/* Passenger requests */}
          {bookings.length > 0 && (
            <div className="mt-4 border-t border-stone-line pt-3">
              <p className="mb-2.5 text-tiny font-bold uppercase tracking-wide text-ink-faint">Passengers &amp; requests</p>
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-field border border-stone-line bg-paper-deep/50 p-3">
                    <div className="min-w-0">
                      <p className="text-body font-semibold text-ink">
                        {b.passenger} · <span className="num">{b.seats}</span> seat{b.seats > 1 ? "s" : ""}
                      </p>
                      <p className="num mt-0.5 text-small text-ink-soft">
                        {cityDisplay(b.pickupPoint.split(",")[0])} → {cityDisplay(b.dropPoint.split(",")[0])} · {inr(b.totalPrice)} · {timeAgo(b.createdAt)}
                      </p>
                      {b.message && <p className="mt-1 text-small italic text-ink-soft">“{b.message}”</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={b.status} />
                      {b.status === "PENDING" && (
                        <>
                          <Button size="sm" variant="pri" onClick={() => bookingAction.mutate({ bookingId: b.id, action: "accept" })} loading={bookingAction.isPending}>
                            Accept
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => bookingAction.mutate({ bookingId: b.id, action: "reject" })}>
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </>
                      )}
                      <Link href={`/dashboard/messages?thread=${b.id}`}>
                        <Button size="sm" variant="ghost">Chat</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      ))}

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this ride?"
        description="All accepted and pending bookings on this ride will be cancelled and passengers notified. Paid passengers are refunded in full."
        confirmLabel="Cancel ride"
        destructive
        loading={action.isPending}
        onConfirm={() => cancelTarget && action.mutate({ id: cancelTarget, path: "cancel" })}
        onCancel={() => setCancelTarget(null)}
      />
      <ConfirmDialog
        open={!!completeTarget}
        title="Mark this ride completed?"
        description="Confirmed passengers' bookings will be marked completed, unlocking reviews from your riders."
        confirmLabel="Mark completed"
        onConfirm={() => completeTarget && action.mutate({ id: completeTarget, path: "complete" })}
        onCancel={() => setCompleteTarget(null)}
      />
    </div>
  );
}
