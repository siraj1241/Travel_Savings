"use client";

import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Car, Plus, Users, Ban, CheckCircle2, XCircle, Check, ArrowRight } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Ride, RideBooking } from "@/types";
import { inr, prettyDate, prettyTime, timeAgo } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/card";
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
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Published rides</h1>
        <Link href="/rides/publish"><Button size="sm" variant="accent"><Plus className="h-4 w-4" /> Publish new ride</Button></Link>
      </div>

      {isLoading && [1, 2].map((i) => <CardSkeleton key={i} />)}
      {isError && <ErrorState message="Could not load your rides." onRetry={() => refetch()} />}
      {!isLoading && !isError && rides.length === 0 && (
        <EmptyState
          icon={<Car className="h-6 w-6" />}
          title="No rides published yet"
          description="Turn your daily commute or weekend trip into earnings — you keep 100% of the seat price."
          action={<Link href="/rides/publish"><Button size="sm" variant="accent">Publish your first ride</Button></Link>}
        />
      )}

      {rides.map(({ ride, bookings, pendingRequests }) => (
        <Card key={ride.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">{ride.from} → {ride.to}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {prettyDate(ride.date)} · {prettyTime(ride.departureTime)} · {ride.vehicle.make} {ride.vehicle.model}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ride.status} />
              <Badge variant="accent">{inr(ride.pricePerSeat)}/seat</Badge>
              {pendingRequests > 0 && <Badge variant="warning"><Users className="h-3 w-3" /> {pendingRequests} pending</Badge>}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {ride.status === "DRAFT" && (
              <Button size="sm" onClick={() => action.mutate({ id: ride.id, path: "publish" })} loading={action.isPending}>
                <Check className="h-3.5 w-3.5" /> Publish now
              </Button>
            )}
            {["DRAFT", "PUBLISHED", "FULL"].includes(ride.status) && (
              <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => setCancelTarget(ride.id)}>
                <Ban className="h-3.5 w-3.5" /> Cancel ride
              </Button>
            )}
            {ride.status === "PUBLISHED" && new Date(`${ride.date}T${ride.departureTime}`) < new Date() && (
              <Button size="sm" variant="secondary" onClick={() => setCompleteTarget(ride.id)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
              </Button>
            )}
            <Link href={`/travel/ride/${ride.id}?date=${ride.date}`}>
              <Button size="sm" variant="outline">View listing <ArrowRight className="h-3.5 w-3.5" /></Button>
            </Link>
          </div>

          {/* Passenger requests */}
          {bookings.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-400">Passengers &amp; requests</p>
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{b.passenger} · {b.seats} seat{b.seats > 1 ? "s" : ""}</p>
                      <p className="text-xs text-slate-400">
                        {b.pickupPoint.split(",")[0]} → {b.dropPoint.split(",")[0]} · {inr(b.totalPrice)} · {timeAgo(b.createdAt)}
                      </p>
                      {b.message && <p className="mt-1 text-xs italic text-slate-500">“{b.message}”</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={b.status} />
                      {b.status === "PENDING" && (
                        <>
                          <Button size="sm" onClick={() => bookingAction.mutate({ bookingId: b.id, action: "accept" })} loading={bookingAction.isPending}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" className="!text-red-600" onClick={() => bookingAction.mutate({ bookingId: b.id, action: "reject" })}>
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
