"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Car, Star, BadgeCheck, MapPin, Users, Zap, MessageSquare, Clock, Luggage, Music, Cigarette, Dog, ArrowRight, ArrowLeft, ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api-client";
import type { Ride, RideReview, RideBooking } from "@/types";
import { inr, prettyDate, prettyTime, durationLabel, timeAgo, cityDisplay } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Card, CardHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast-store";

/** Fare-summary row — muted label left, dotted leader, value right. */
function FareRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="muted shrink-0">{label}</dt>
      <span className="flex-1 border-b border-dotted border-stone-dark/60" aria-hidden />
      <dd className="shrink-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

function RideDetailInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const date = sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const seatsWanted = Number(sp.get("seats") ?? 1);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [seats, setSeats] = useState(Math.min(seatsWanted, 2));
  const [pickup, setPickup] = useState("");
  const [drop, setDrop] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["ride-detail", id, date],
    queryFn: () => api.get<{ ride: Ride; reviews: RideReview[] }>(`/rides/${id}?date=${date}`),
  });

  const book = useMutation({
    mutationFn: () =>
      api.post<{ booking: { ref: string }; instant: boolean; rideBooking: RideBooking }>("/bookings/ride", {
        rideId: id,
        date,
        seats,
        pickupPoint: pickup,
        dropPoint: drop,
        message: message || null,
      }),
    onSuccess: (data) => {
      setBookingOpen(false);
      toast.success(
        data.instant ? "Seat booked instantly 🎉" : "Request sent ⏳",
        data.instant ? "Complete payment to confirm." : "The driver usually replies within 2 hours.",
      );
      router.push(`/booking/${data.booking.ref}`);
    },
    onError: (err) => {
      toast.error("Could not book", err instanceof Error ? err.message : undefined);
      refetch();
    },
  });

  function confirmBooking() {
    const e: Record<string, string> = {};
    if (!pickup) e.pickup = "Pick a pickup point";
    if (!drop) e.drop = "Pick a drop-off point";
    if (seats < 1) e.seats = "Pick at least one seat";
    setErrors(e);
    if (Object.keys(e).length === 0) book.mutate();
  }

  if (isError) return <div className="wrap msec"><ErrorState message="This ride is no longer available." onRetry={() => refetch()} /></div>;
  const ride = data?.ride;
  const reviews = data?.reviews ?? [];

  return (
    <div className="wrap msec">
      {isLoading || !ride ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          {/* Head block */}
          <div className="mb-6">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1 text-small font-bold text-ink-soft transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to results
            </button>
            <h1 className="mt-3 flex flex-wrap items-center gap-2 text-h2 text-ink">
              <Car className="h-6 w-6 shrink-0 text-honey-600" aria-hidden /> {cityDisplay(ride.from)}{" "}
              <ArrowRight className="h-5 w-5 shrink-0 text-ink-faint" aria-hidden /> {cityDisplay(ride.to)}
            </h1>
            <p className="muted mt-1 text-small">
              <span className="num">{prettyDate(ride.date)}</span> ·{" "}
              <span className="num">{prettyTime(ride.departureTime)} → {prettyTime(ride.arrivalTime)}</span> ·{" "}
              <span className="num">{durationLabel(ride.durationMinutes)}</span> ·{" "}
              <span className="num">{ride.distanceKm} km</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant={ride.seatsAvailable > 2 ? "success" : "warning"}>
                <Users className="h-3 w-3" aria-hidden /> <span className="num">{ride.seatsAvailable}</span> of <span className="num">{ride.seatsTotal}</span> free
              </Badge>
              {ride.instantBooking
                ? <Badge variant="accent"><Zap className="h-3 w-3" aria-hidden /> Instant</Badge>
                : <Badge variant="info">Driver approval</Badge>}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              {/* Driver card */}
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <Avatar name={ride.driver.name} src={ride.driver.avatarUrl} size="lg" />
                    <div>
                      <p className="flex items-center gap-1.5 text-h3 text-ink">
                        {ride.driver.name}
                        {ride.driver.verified && <BadgeCheck className="h-5 w-5 text-meel-emerald" aria-label="Verified" />}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-small">
                        <Star className="h-3.5 w-3.5 fill-honey-400 text-honey-400" aria-hidden />{" "}
                        <span className="num font-bold text-ink">{ride.driver.rating}</span>{" "}
                        <span className="text-ink-soft">(<span className="num">{ride.driver.ratingCount}</span> reviews)</span>
                      </p>
                      <p className="mt-0.5 text-tiny text-ink-faint">
                        <span className="num">{ride.driver.ridesCompleted}</span> rides completed · member since{" "}
                        <span className="num">{ride.driver.memberSince.slice(0, 4)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="num text-h3 font-extrabold text-ink">{inr(ride.pricePerSeat)}</p>
                    <p className="text-tiny text-ink-faint">per seat · 0% commission</p>
                  </div>
                </div>
              </Card>

              {/* Vehicle + journey */}
              <Card className="p-5">
                <CardHead title="Journey & vehicle" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-field bg-paper-deep/70 p-3.5">
                    <p className="text-small font-bold text-ink">{ride.vehicle.make} {ride.vehicle.model}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-small text-ink-soft">
                      <Car className="h-3.5 w-3.5 shrink-0 text-honey-600" aria-hidden /> {ride.vehicle.type} · {ride.vehicle.color}
                    </p>
                    <p className="mt-0.5 text-tiny text-ink-faint">
                      Plate <span className="num">{ride.vehicle.plate}</span>{ride.vehicle.ac ? " · AC" : " · Non-AC"}
                    </p>
                  </div>
                  <div className="rounded-field bg-paper-deep/70 p-3.5 text-small text-ink-soft">
                    <p className="font-bold text-ink"><span className="num">{prettyDate(ride.date)}</span></p>
                    <p className="mt-1">
                      <span className="num">{prettyTime(ride.departureTime)} → {prettyTime(ride.arrivalTime)}</span> ·{" "}
                      <span className="num">{durationLabel(ride.durationMinutes)}</span>
                    </p>
                    <p className="mt-1 text-ink-faint">
                      <span className="num">{ride.distanceKm}</span> km · {cityDisplay(ride.from)} → {cityDisplay(ride.to)}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Stops */}
              <Card className="p-5">
                <CardHead title="Pickup & drop-off points" />
                <ol className="relative space-y-4 border-l-2 border-dashed border-stone-line pl-5">
                  {ride.stops.map((s, i) => (
                    <li key={s.id} className="relative">
                      <span className={`absolute -left-[26px] h-3.5 w-3.5 rounded-full ring-4 ring-paper-card ${s.kind === "STOP" ? "bg-stone-dark" : "bg-honey-400"}`} aria-hidden />
                      <p className="flex items-center gap-2 text-body font-semibold text-ink">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-honey-600" aria-hidden /> {s.name}
                      </p>
                      <p className="mt-0.5 text-small text-ink-faint">
                        {s.kind === "START" ? "Departs" : s.kind === "END" ? "Arrives" : s.kind === "STOP" ? "Break" : "Board/alight"} ·{" "}
                        <span className="num">{prettyTime(minutesToTime(ride.departureTime, s.minutesFromStart))}</span>
                      </p>
                      {i === ride.stops.length - 1 && null}
                    </li>
                  ))}
                </ol>
              </Card>

              {/* Preferences / rules */}
              <Card className="p-5">
                <CardHead title="Ride rules & luggage" />
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Rule icon={<Cigarette className="h-4 w-4" />} label="Smoking" value={ride.preferences.smoking ? "Allowed" : "Not allowed"} ok={!ride.preferences.smoking} />
                  <Rule icon={<Dog className="h-4 w-4" />} label="Pets" value={ride.preferences.pets ? "Welcome" : "No pets"} ok={ride.preferences.pets} />
                  <Rule icon={<Music className="h-4 w-4" />} label="Music" value={ride.preferences.music ? "Played on board" : "Quiet ride"} ok={ride.preferences.music} />
                  <Rule icon={<Luggage className="h-4 w-4" />} label="Luggage" value={`${ride.preferences.luggage.toLowerCase()} bags · max ${ride.preferences.maxBackpacksPerSeat}/seat`} ok />
                  <Rule icon={<MessageSquare className="h-4 w-4" />} label="Chat" value={ride.preferences.chatty === "QUIET" ? "Prefers quiet" : ride.preferences.chatty === "CHATTY" ? "Loves chatting" : "Happy to talk"} ok />
                  <Rule icon={<Clock className="h-4 w-4" />} label="Detour" value={`Up to ${ride.preferences.detour} min`} ok />
                </div>
                {ride.preferences.additionalInstructions && (
                  <p className="mt-4 rounded-field bg-honey-50 p-3 text-small leading-relaxed text-honey-800">
                    Driver&apos;s note: “{ride.preferences.additionalInstructions}”
                  </p>
                )}
              </Card>

              {/* Reviews */}
              <Card className="p-5">
                <CardHead
                  title="Rider reviews"
                  action={<span className="num text-small font-bold text-ink-soft">({reviews.length})</span>}
                />
                {reviews.length === 0 ? (
                  <p className="text-body text-ink-faint">No reviews yet — be the first to ride with {ride.driver.name.split(" ")[0]}.</p>
                ) : (
                  <div className="divide-y divide-stone-line">
                    {reviews.map((r) => (
                      <div key={r.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                        <Avatar name={r.authorName} size="sm" />
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
                            {r.authorName}
                            <span className="flex items-center gap-0.5 text-small">
                              <Star className="h-3 w-3 fill-honey-400 text-honey-400" aria-hidden />
                              <span className="num">{r.rating}</span>
                            </span>
                            <span className="text-tiny font-normal text-ink-faint">{timeAgo(r.createdAt)}</span>
                          </p>
                          <p className="mt-1 text-body leading-relaxed text-ink-soft">{r.comment}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Fare summary / booking panel */}
            <aside className="h-fit lg:sticky lg:top-20">
              <Card className="p-5">
                <CardHead title="Fare summary" />
                <p className="text-small leading-relaxed text-ink-soft">
                  {ride.instantBooking
                    ? "Seats confirm immediately once you complete payment."
                    : `${ride.driver.name.split(" ")[0]} reviews requests before seats are locked — usually within 2 hours.`}
                </p>
                <dl className="mt-4 space-y-2.5 text-small">
                  <FareRow label="Date"><span className="num">{prettyDate(ride.date)}</span></FareRow>
                  <FareRow label="Departs"><span className="num">{prettyTime(ride.departureTime)}</span></FareRow>
                  <FareRow label="Seats free"><span className="num">{ride.seatsAvailable}</span></FareRow>
                </dl>
                <div className="mt-4 border-t-2 border-stone-dark pt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-h4 font-bold text-ink">Price / seat</span>
                    <span className="num text-h3 font-extrabold text-ink">{inr(ride.pricePerSeat)}</span>
                  </div>
                </div>
                {!user ? (
                  <Link href={`/login?next=/travel/ride/${id}?date=${ride.date}&seats=${seatsWanted}`}>
                    <Button block size="lg" variant="out" className="mt-4">Sign in to book</Button>
                  </Link>
                ) : user.id === ride.driverId ? (
                  <p className="mt-4 rounded-field bg-stone-chip p-3 text-center text-small text-ink-soft">
                    This is your ride — manage it from the dashboard.
                  </p>
                ) : (
                  <Button block size="lg" variant="pri" className="mt-4" onClick={() => setBookingOpen(true)} disabled={ride.seatsAvailable === 0}>
                    {ride.seatsAvailable === 0 ? "Fully booked" : "Request seats"}
                  </Button>
                )}
                <p className="mt-3 flex items-center justify-center gap-1.5 text-tiny text-ink-faint">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-meel-emerald" aria-hidden /> Phone-verified drivers · in-app chat after booking
                </p>
              </Card>
            </aside>
          </div>
        </>
      )}

      {/* Booking modal */}
      <Modal open={bookingOpen} onClose={() => setBookingOpen(false)} title="Request seats">
        {ride && (
          <div className="space-y-4">
            <Select label="How many seats?" value={seats} onChange={(e) => setSeats(Number(e.target.value))} error={errors.seats}>
              {Array.from({ length: Math.min(ride.seatsAvailable, 6) }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n} seat{n > 1 ? "s" : ""} · {inr(ride.pricePerSeat * n)}</option>
              ))}
            </Select>
            <Select label="Pickup point" value={pickup} onChange={(e) => setPickup(e.target.value)} error={errors.pickup}>
              <option value="">Choose where you board…</option>
              {ride.stops.filter((s) => ["START", "PICKUP", "STOP"].includes(s.kind)).map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </Select>
            <Select label="Drop-off point" value={drop} onChange={(e) => setDrop(e.target.value)} error={errors.drop}>
              <option value="">Choose where you get off…</option>
              {ride.stops.filter((s) => ["END", "DROP", "STOP"].includes(s.kind)).map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </Select>
            <Textarea label="Message to driver (optional)" placeholder="Hey! I'm flexible on the pickup time…" value={message} onChange={(e) => setMessage(e.target.value)} />
            <div className="flex items-baseline justify-between rounded-field bg-honey-50 p-3.5">
              <span className="text-body font-semibold text-honey-900">Total</span>
              <span className="num text-h3 font-extrabold text-honey-900">{inr(ride.pricePerSeat * seats)}</span>
            </div>
            <Button block variant="pri" onClick={confirmBooking} loading={book.isPending}>
              {ride.instantBooking ? "Book instantly" : "Send request"} <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Rule({ icon, label, value, ok = true }: { icon: React.ReactNode; label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-field border border-stone-line p-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-field ${ok ? "bg-meel-emeraldSoft text-meel-emerald" : "bg-stone-chip text-ink-faint"}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-tiny font-medium text-ink-faint">{label}</p>
        <p className="text-small font-semibold text-ink-soft">{value}</p>
      </div>
    </div>
  );
}

function minutesToTime(departure: string, minutes: number): string {
  const [h, m] = departure.split(":").map(Number);
  const total = ((h * 60 + m + minutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default function RideDetailPage() {
  return (
    <Suspense>
      <RideDetailInner />
    </Suspense>
  );
}
