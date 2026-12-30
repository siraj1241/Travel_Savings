"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Bus as BusIcon, Info, MapPin, ArrowRight, Star, Users } from "lucide-react";
import { api } from "@/lib/api-client";
import type { BusDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

function BusDetailInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const date = sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const passengers = Number(sp.get("passengers") ?? 1);

  const [selected, setSelected] = useState<string[]>([]);
  const [boarding, setBoarding] = useState("");
  const [dropping, setDropping] = useState("");
  const [contact, setContact] = useState({ name: user?.name ?? "", age: "", phone: user?.phone ?? "", email: user?.email ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: bus, isLoading, isError, refetch } = useQuery({
    queryKey: ["bus-detail", id, date],
    queryFn: () => api.get<BusDetail>(`/buses/${id}?date=${date}`),
  });

  const sleeper = bus ? bus.busType.includes("Sleeper") : false;

  const seatsByRow = useMemo(() => {
    if (!bus) return [];
    const rows = new Map<number, typeof bus.seats>();
    for (const s of bus.seats) {
      const list = rows.get(s.row) ?? [];
      list.push(s);
      rows.set(s.row, list);
    }
    return [...rows.entries()].sort((a, b) => a[0] - b[0]);
  }, [bus]);

  const total = selected.reduce((sum, sid) => sum + (bus?.seats.find((s) => s.id === sid)?.price ?? 0), 0);

  function toggleSeat(seatId: string) {
    setSelected((cur) => {
      if (cur.includes(seatId)) return cur.filter((s) => s !== seatId);
      if (cur.length >= passengers) {
        toast.info(`Select up to ${passengers} seat${passengers > 1 ? "s" : ""}`);
        return cur;
      }
      return [...cur, seatId];
    });
  }

  const book = useMutation({
    mutationFn: () =>
      api.post<{ booking: Booking }>("/bookings/bus", {
        scheduleId: id,
        date,
        seatIds: selected,
        boardingPoint: boarding,
        droppingPoint: dropping,
        passengerName: contact.name,
        passengerAge: Number(contact.age),
        passengerPhone: contact.phone,
        contactEmail: contact.email,
      }),
    onSuccess: (data) => {
      toast.success("Seats held for 15 minutes", "Complete payment to confirm your tickets.");
      router.push(`/booking/${data.booking.ref}`);
    },
    onError: (err) => {
      toast.error("Could not hold seats", err instanceof Error ? err.message : undefined);
      refetch();
    },
  });

  function submit() {
    const e: Record<string, string> = {};
    if (selected.length !== passengers) e.seats = `Select ${passengers} seat${passengers > 1 ? "s" : ""} — you picked ${selected.length}`;
    if (!boarding) e.boarding = "Choose a boarding point";
    if (!dropping) e.dropping = "Choose a drop point";
    if (contact.name.trim().length < 2) e.name = "Passenger name is required";
    if (!contact.age || Number(contact.age) < 1 || Number(contact.age) > 120) e.age = "Enter a valid age";
    if (!/^\+91\d{10}$/.test(contact.phone)) e.phone = "Use +91 followed by 10 digits";
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) e.email = "Enter a valid email";
    setErrors(e);
    if (Object.keys(e).length === 0) book.mutate();
  }

  if (isError) return <div className="container-app py-10"><ErrorState message="This bus is no longer available for the selected date." onRetry={() => refetch()} /></div>;

  return (
    <div className="container-app py-6">
      {/* Header */}
      <div className="card mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <BusIcon className="h-5 w-5 text-brand-600" /> {bus?.operator.name ?? "Bus"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {bus ? `${prettyDate(date)} · ${prettyTime(bus.departureTime)} → ${prettyTime(bus.arrivalTime)} · ${durationLabel(bus.durationMinutes)} · ${bus.busType}` : ""}
            </p>
          </div>
          {bus && (
            <div className="flex items-center gap-2">
              <Badge variant="neutral" className="!bg-slate-50"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {bus.operator.rating}</Badge>
              <Badge variant={bus.seatsAvailable > 8 ? "success" : "warning"}><Users className="h-3 w-3" /> {bus.seatsAvailable} seats left</Badge>
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : bus ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Seat selection */}
            <Card>
              <h2 className="text-sm font-bold text-slate-900">Choose your seats <span className="font-medium text-slate-400">({selected.length}/{passengers})</span></h2>
              <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-slate-300 bg-white" /> Available</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-slate-400 bg-slate-400" /> Occupied</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-brand-500 bg-brand-100" /> Selected</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-pink-300 bg-pink-50" /> Ladies</span>
              </div>
              <div className="mt-6 overflow-x-auto scrollbar-thin">
                <div className="mx-auto flex w-fit gap-2 rounded-2xl border-2 border-slate-200 p-3">
                  <div className="flex flex-col justify-end pr-1 text-lg text-slate-300" aria-hidden>🚍</div>
                  <div className="space-y-2">
                    {seatsByRow.map(([row, seats]) => (
                      <div key={row} className="flex gap-2">
                        {seats.map((s) => (
                          <button
                            key={s.id}
                            onClick={() => s.status === "AVAILABLE" && toggleSeat(s.id)}
                            disabled={s.status !== "AVAILABLE"}
                            aria-label={`Seat ${s.number}${s.status === "OCCUPIED" ? " (occupied)" : `, ₹${s.price}`}${s.forLadies ? " (ladies)" : ""}`}
                            aria-pressed={selected.includes(s.id)}
                            className={clsx(
                              "flex flex-col items-center justify-center border-2 text-[9px] font-bold transition-all",
                              sleeper ? "h-10 w-14 rounded-lg" : "h-12 w-12 rounded-md",
                              s.status === "OCCUPIED" && "cursor-not-allowed border-slate-400 bg-slate-400 text-white opacity-60",
                              s.status === "AVAILABLE" && !selected.includes(s.id) && (s.forLadies ? "border-pink-300 bg-pink-50 text-pink-500 hover:border-pink-500" : "border-slate-300 bg-white text-slate-500 hover:border-brand-500"),
                              selected.includes(s.id) && "border-brand-500 bg-brand-100 text-brand-700 ring-2 ring-brand-200",
                            )}
                          >
                            {s.number}
                            {s.status === "AVAILABLE" && <span className="text-[8px] font-medium opacity-70">₹{s.price}</span>}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {errors.seats && <p className="field-error mt-3" role="alert"><Info className="h-3.5 w-3.5" /> {errors.seats}</p>}
            </Card>

            {/* Boarding & dropping */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">Boarding &amp; dropping points</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label="Boarding point" value={boarding} onChange={(e) => setBoarding(e.target.value)} error={errors.boarding}>
                  <option value="">Select pickup…</option>
                  {bus.boardingPoints.map((p) => (
                    <option key={p.id} value={p.name}>{p.time} — {p.name}</option>
                  ))}
                </Select>
                <Select label="Dropping point" value={dropping} onChange={(e) => setDropping(e.target.value)} error={errors.dropping}>
                  <option value="">Select drop…</option>
                  {bus.droppingPoints.map((p) => (
                    <option key={p.id} value={p.name}>{p.time} — {p.name}</option>
                  ))}
                </Select>
              </div>
              <div className="mt-3 grid gap-1.5 text-xs text-slate-500">
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-brand-500" /> {bus.boardingPoints[0]?.address}</p>
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-red-400" /> {bus.droppingPoints[0]?.address}</p>
              </div>
            </Card>

            {/* Passenger info */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">Passenger &amp; contact information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Passenger name" placeholder="As per ID" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} error={errors.name} />
                <Input label="Age" type="number" min={1} max={120} placeholder="e.g. 28" value={contact.age} onChange={(e) => setContact({ ...contact, age: e.target.value })} error={errors.age} />
                <Input label="Mobile" placeholder="+919812345678" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} error={errors.phone} hint="Ticket & travel updates" />
                <Input label="Email" type="email" placeholder="you@example.com" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} error={errors.email} hint="e-Ticket is sent here" />
              </div>
            </Card>
          </div>

          {/* Summary */}
          <aside className="h-fit lg:sticky lg:top-20">
            <Card className="border-brand-200">
              <h2 className="text-sm font-bold text-slate-900">Booking summary</h2>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between"><dt className="text-slate-500">Route</dt><dd className="font-semibold text-slate-800">{bus.from} → {bus.to}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Date</dt><dd className="font-semibold text-slate-800">{prettyDate(date)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Seats</dt><dd className="font-semibold text-slate-800">{selected.length ? selected.map((sid) => bus.seats.find((s) => s.id === sid)!.number).join(", ") : "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Boarding</dt><dd className="font-semibold text-slate-800">{boarding || "—"}</dd></div>
              </dl>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-slate-700">Total</span>
                  <span className="text-2xl font-extrabold text-slate-900">{inr(total)}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{selected.length} seat{selected.length !== 1 ? "s" : ""} × live fare · taxes included</p>
              </div>
              {!user ? (
                <Link href={`/login?next=/travel/bus/${id}?date=${date}&passengers=${passengers}`}>
                  <Button block className="mt-4" variant="secondary">Sign in to book</Button>
                </Link>
              ) : (
                <Button block className="mt-4" onClick={submit} loading={book.isPending}>
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">
                Seats are held for 15 minutes after you continue. {bus.cancellationPolicy}
              </p>
            </Card>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

export default function BusDetailPage() {
  return (
    <Suspense>
      <BusDetailInner />
    </Suspense>
  );
}
