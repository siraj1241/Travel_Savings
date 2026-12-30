"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Car, Star, BadgeCheck, MapPin, Users, Zap, MessageSquare, Clock, Luggage, Music, Cigarette, Dog, ArrowRight, ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api-client";
import type { Ride, RideReview, RideBooking } from "@/types";
import { inr, prettyDate, prettyTime, durationLabel, timeAgo } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast-store";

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

  if (isError) return <div className="container-app py-10"><ErrorState message="This ride is no longer available." onRetry={() => refetch()} /></div>;
  const ride = data?.ride;
  const reviews = data?.reviews ?? [];

  return (
    <div className="container-app py-6">
      {isLoading || !ride ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Driver card */}
            <Card className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar name={ride.driver.name} src={ride.driver.avatarUrl} size="lg" />
                <div>
                  <p className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                    {ride.driver.name}
                    {ride.driver.verified && <BadgeCheck className="h-5 w-5 text-emerald-500" aria-label="Verified" />}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {ride.driver.rating} ({ride.driver.ratingCount} reviews)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{ride.driver.ridesCompleted} rides completed · member since {ride.driver.memberSince.slice(0, 4)}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold text-slate-900">{inr(ride.pricePerSeat)}</p>
                <p className="text-[11px] text-slate-400">per seat · 0% commission</p>
              </div>
            </Card>

            {/* Vehicle + journey */}
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Journey &amp; vehicle</h2>
                <Badge variant={ride.seatsAvailable > 2 ? "success" : "warning"}><Users className="h-3 w-3" /> {ride.seatsAvailable} of {ride.seatsTotal} free</Badge>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs font-bold text-slate-700">{ride.vehicle.make} {ride.vehicle.model}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Car className="h-3.5 w-3.5" /> {ride.vehicle.type} · {ride.vehicle.color}</p>
                  <p className="mt-0.5 text-xs text-slate-400">Plate {ride.vehicle.plate}{ride.vehicle.ac ? " · AC" : " · Non-AC"}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                  <p className="font-bold text-slate-700">{prettyDate(ride.date)}</p>
                  <p className="mt-1">{prettyTime(ride.departureTime)} → {prettyTime(ride.arrivalTime)} · {durationLabel(ride.durationMinutes)}</p>
                  <p className="mt-1 text-slate-400">{ride.distanceKm} km · {ride.from} → {ride.to}</p>
                </div>
              </div>
            </Card>

            {/* Stops */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">Pickup &amp; drop-off points</h2>
              <ol className="relative space-y-4 border-l-2 border-dashed border-slate-200 pl-5">
                {ride.stops.map((s, i) => (
                  <li key={s.id} className="relative">
                    <span className={`absolute -left-[26px] h-3.5 w-3.5 rounded-full ring-4 ring-white ${s.kind === "STOP" ? "bg-slate-300" : "bg-brand-500"}`} aria-hidden />
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <MapPin className="h-3.5 w-3.5 text-brand-500" /> {s.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {s.kind === "START" ? "Departs" : s.kind === "END" ? "Arrives" : s.kind === "STOP" ? "Break" : "Board/alight"} · {prettyTime(minutesToTime(ride.departureTime, s.minutesFromStart))}
                    </p>
                    {i === ride.stops.length - 1 && null}
                  </li>
                ))}
              </ol>
            </Card>

            {/* Preferences / rules */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">Ride rules &amp; luggage</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Rule icon={<Cigarette className="h-4 w-4" />} label="Smoking" value={ride.preferences.smoking ? "Allowed" : "Not allowed"} ok={!ride.preferences.smoking} />
                <Rule icon={<Dog className="h-4 w-4" />} label="Pets" value={ride.preferences.pets ? "Welcome" : "No pets"} ok={ride.preferences.pets} />
                <Rule icon={<Music className="h-4 w-4" />} label="Music" value={ride.preferences.music ? "Played on board" : "Quiet ride"} ok={ride.preferences.music} />
                <Rule icon={<Luggage className="h-4 w-4" />} label="Luggage" value={`${ride.preferences.luggage.toLowerCase()} bags · max ${ride.preferences.maxBackpacksPerSeat}/seat`} ok />
                <Rule icon={<MessageSquare className="h-4 w-4" />} label="Chat" value={ride.preferences.chatty === "QUIET" ? "Prefers quiet" : ride.preferences.chatty === "CHATTY" ? "Loves chatting" : "Happy to talk"} ok />
                <Rule icon={<Clock className="h-4 w-4" />} label="Detour" value={`Up to ${ride.preferences.detour} min`} ok />
              </div>
              {ride.preferences.additionalInstructions && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                  Driver&apos;s note: “{ride.preferences.additionalInstructions}”
                </p>
              )}
            </Card>

            {/* Reviews */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">
                Rider reviews <span className="font-medium text-slate-400">({reviews.length})</span>
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-400">No reviews yet — be the first to ride with {ride.driver.name.split(" ")[0]}.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="flex gap-3 border-b border-slate-50 pb-4 last:border-0 last:pb-0">
                      <Avatar name={r.authorName} size="sm" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                          {r.authorName}
                          <span className="flex items-center gap-0.5 text-xs text-amber-500">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r.rating}
                          </span>
                          <span className="text-[11px] font-normal text-slate-400">{timeAgo(r.createdAt)}</span>
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-slate-500">{r.comment}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Booking panel */}
          <aside className="h-fit lg:sticky lg:top-20">
            <Card className="border-accent-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Book this ride</h2>
                {ride.instantBooking ? <Badge variant="accent"><Zap className="h-3 w-3" /> Instant</Badge> : <Badge variant="info">Driver approval</Badge>}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {ride.instantBooking
                  ? "Seats confirm immediately once you complete payment."
                  : `${ride.driver.name.split(" ")[0]} reviews requests before seats are locked — usually within 2 hours.`}
              </p>
              <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                <p className="flex justify-between"><span>Date</span><span className="font-semibold">{prettyDate(ride.date)}</span></p>
                <p className="flex justify-between"><span>Departs</span><span className="font-semibold">{prettyTime(ride.departureTime)}</span></p>
                <p className="flex justify-between"><span>Seats free</span><span className="font-semibold">{ride.seatsAvailable}</span></p>
                <p className="flex justify-between"><span>Price / seat</span><span className="font-bold text-slate-900">{inr(ride.pricePerSeat)}</span></p>
              </div>
              {!user ? (
                <Link href={`/login?next=/travel/ride/${id}?date=${ride.date}&seats=${seatsWanted}`}>
                  <Button block variant="secondary" className="mt-4">Sign in to book</Button>
                </Link>
              ) : user.id === ride.driverId ? (
                <p className="mt-4 rounded-xl bg-slate-100 p-3 text-center text-xs text-slate-500">This is your ride — manage it from the dashboard.</p>
              ) : (
                <Button block variant="accent" className="mt-4" onClick={() => setBookingOpen(true)} disabled={ride.seatsAvailable === 0}>
                  {ride.seatsAvailable === 0 ? "Fully booked" : "Request seats"}
                </Button>
              )}
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Phone-verified drivers · in-app chat after booking
              </p>
            </Card>
          </aside>
        </div>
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
            <div className="flex items-baseline justify-between rounded-xl bg-brand-50 p-3.5">
              <span className="text-sm font-semibold text-brand-900">Total</span>
              <span className="text-xl font-extrabold text-brand-900">{inr(ride.pricePerSeat * seats)}</span>
            </div>
            <Button block variant="accent" onClick={confirmBooking} loading={book.isPending}>
              {ride.instantBooking ? "Book instantly" : "Send request"} <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Rule({ icon, label, value, ok = true }: { icon: React.ReactNode; label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${ok ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>{icon}</span>
      <div>
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <p className="text-xs font-semibold text-slate-700">{value}</p>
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
