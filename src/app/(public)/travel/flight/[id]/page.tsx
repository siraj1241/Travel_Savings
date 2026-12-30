"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plane, Briefcase, Info, ArrowRight, X } from "lucide-react";
import { api } from "@/lib/api-client";
import type { FlightDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

interface PaxRow {
  name: string;
  age: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  idType: "AADHAAR" | "PASSPORT" | "PAN";
  idNumber: string;
}

function FlightDetailInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const date = sp.get("date") ?? new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const cabin = (sp.get("cabin") as "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS") ?? "ECONOMY";
  const paxCount = Number(sp.get("passengers") ?? 1);

  const [rows, setRows] = useState<PaxRow[]>(
    Array.from({ length: paxCount }, (_, i) => ({ name: i === 0 ? user?.name ?? "" : "", age: "", gender: "MALE", idType: "AADHAAR", idNumber: "" })),
  );
  const [seats, setSeats] = useState<string[]>([]);
  const [email, setEmail] = useState(user?.email ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: flight, isLoading, isError, refetch } = useQuery({
    queryKey: ["flight-detail", id, date, cabin],
    queryFn: () => api.get<FlightDetail>(`/flights/${id}?date=${date}&cabin=${cabin}`),
  });

  const seatFee = seats.reduce((sum, num) => sum + (flight?.seats?.find((s) => s.number === num)?.extraFee ?? 0), 0);
  const fare = flight?.fare[cabin] ?? flight?.fare.ECONOMY;
  const total = (fare?.total ?? 0) * rows.length + seatFee;

  const book = useMutation({
    mutationFn: () =>
      api.post<{ booking: Booking }>("/bookings/flight", {
        flightId: id,
        date,
        cabin,
        seatNumbers: seats,
        passengers: rows.map((r) => ({ name: r.name, age: Number(r.age), gender: r.gender, idType: r.idType, idNumber: r.idNumber })),
        contactEmail: email,
      }),
    onSuccess: (data) => {
      toast.success("Fare held for 15 minutes", "Complete payment to confirm your flight.");
      router.push(`/booking/${data.booking.ref}`);
    },
    onError: (err) => {
      toast.error("Could not hold fare", err instanceof Error ? err.message : undefined);
      refetch();
    },
  });

  function toggleSeat(num: string) {
    setSeats((cur) => (cur.includes(num) ? cur.filter((s) => s !== num) : cur.length >= rows.length ? cur : [...cur, num]));
  }

  function submit() {
    const e: Record<string, string> = {};
    rows.forEach((r, i) => {
      if (r.name.trim().length < 2) e[`name${i}`] = "Name required";
      if (!r.age || Number(r.age) < 12) e[`age${i}`] = "Adults 12+ (add infants separately)";
      if (!/^\S{4,}$/.test(r.idNumber)) e[`id${i}`] = "ID number required (min 4 chars)";
    });
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    setErrors(e);
    if (Object.keys(e).length === 0) book.mutate();
  }

  if (isError) return <div className="container-app py-10"><ErrorState message="This flight is no longer available." onRetry={() => refetch()} /></div>;

  return (
    <div className="container-app py-6">
      {isLoading || !flight ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Plane className="h-5 w-5 text-brand-600" /> {flight.airline} {flight.flightNumber}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                {prettyDate(date)} · {flight.from} ({flight.fromCode}) {prettyTime(flight.departureTime)} → {flight.to} ({flight.toCode}) {prettyTime(flight.arrivalTime)} · {durationLabel(flight.durationMinutes)} · {cabin.toLowerCase()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral" className="!bg-slate-50"><Briefcase className="h-3 w-3 text-slate-400" /> Cabin {flight.baggage.cabin} · Check-in {flight.baggage.checkIn}</Badge>
              <Badge variant={fare!.seatsLeft > 6 ? "success" : "warning"}>{fare!.seatsLeft} left at this fare</Badge>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="space-y-5">
              {/* Seat selection */}
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Seat selection <span className="font-medium text-slate-400">({seats.length}/{rows.length})</span></h2>
                  {seats.length > 0 && (
                    <button onClick={() => setSeats([])} className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-500">
                      <X className="h-3.5 w-3.5" /> Clear
                    </button>
                  )}
                </div>
                {flight.seats ? (
                  <>
                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded border-2 border-slate-300" /> Standard</span>
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded border-2 border-accent-400 bg-accent-50" /> Premium (+fee)</span>
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded border-2 border-slate-400 bg-slate-400" /> Taken</span>
                    </div>
                    <div className="mt-5 overflow-x-auto scrollbar-thin">
                      <div className="mx-auto w-fit rounded-2xl border-2 border-slate-200 p-4">
                        <p className="mb-3 text-center text-lg" aria-hidden>✈️ nose ↑</p>
                        <div className="space-y-1.5">
                          {Array.from(new Set(flight.seats.map((s) => s.row))).map((rowNum) => (
                            <div key={rowNum} className="flex items-center gap-1.5">
                              <span className="w-6 text-right text-[10px] font-bold text-slate-300">{rowNum}</span>
                              {flight.seats!.filter((s) => s.row === rowNum).map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => s.status !== "OCCUPIED" && toggleSeat(s.number)}
                                  disabled={s.status === "OCCUPIED"}
                                  aria-label={`Seat ${s.number}${s.legroom ? ", extra legroom" : ""}${s.window ? ", window" : ""}, ₹${s.extraFee} fee`}
                                  aria-pressed={seats.includes(s.number)}
                                  className={clsx(
                                    "h-8 w-8 rounded-md border-2 text-[9px] font-bold transition-all",
                                    s.status === "OCCUPIED" && "cursor-not-allowed border-slate-400 bg-slate-400 text-white opacity-60",
                                    s.status === "AVAILABLE" && s.extraFee === 0 && "border-slate-300 bg-white text-slate-500 hover:border-brand-500",
                                    s.status === "PREMIUM" && "border-accent-400 bg-accent-50 text-accent-700 hover:border-accent-600",
                                    seats.includes(s.number) && "border-brand-500 bg-brand-100 text-brand-700 ring-2 ring-brand-200",
                                  )}
                                >
                                  {s.number}
                                </button>
                              ))}
                              {rowNum === 12 && <span className="ml-2 text-[9px] font-bold text-emerald-500">← exit row</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-4 text-xs leading-relaxed text-slate-500">
                    <strong>{flight.airline}</strong> assigns seats at check-in for this fare — seat selection isn&apos;t available yet.
                  </p>
                )}
              </Card>

              {/* Passengers */}
              <Card>
                <h2 className="mb-4 text-sm font-bold text-slate-900">Traveller details</h2>
                <div className="space-y-4">
                  {rows.map((r, i) => (
                    <div key={i} className="rounded-xl border border-slate-100 p-3.5">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">Traveller {i + 1}</p>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Input label="Full name" placeholder="As per government ID" value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} error={errors[`name${i}`]} />
                        <Input label="Age" type="number" min={12} max={110} value={r.age} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, age: e.target.value } : x)))} error={errors[`age${i}`]} />
                        <Select label="Gender" value={r.gender} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, gender: e.target.value as PaxRow["gender"] } : x)))}>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </Select>
                        <div className="grid grid-cols-2 gap-2">
                          <Select label="ID type" value={r.idType} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, idType: e.target.value as PaxRow["idType"] } : x)))}>
                            <option value="AADHAAR">Aadhaar</option>
                            <option value="PASSPORT">Passport</option>
                            <option value="PAN">PAN</option>
                          </Select>
                          <Input label="ID number" placeholder="XXXX 0000" value={r.idNumber} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, idNumber: e.target.value } : x)))} error={errors[`id${i}`]} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 max-w-sm">
                  <Input label="Contact email" type="email" placeholder="e-Ticket & alerts" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
                </div>
              </Card>
            </div>

            {/* Summary */}
            <aside className="h-fit lg:sticky lg:top-20">
              <Card className="border-brand-200">
                <h2 className="text-sm font-bold text-slate-900">Fare summary</h2>
                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between"><dt className="text-slate-500">Base fare × {rows.length}</dt><dd className="font-semibold text-slate-800">{inr(fare!.base * rows.length)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Taxes &amp; fees</dt><dd className="font-semibold text-slate-800">{inr(fare!.taxes * rows.length)}</dd></div>
                  {seatFee > 0 && (
                    <div className="flex justify-between"><dt className="text-slate-500">Seat fees ({seats.join(", ")})</dt><dd className="font-semibold text-slate-800">{inr(seatFee)}</dd></div>
                  )}
                </dl>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-slate-700">Total</span>
                    <span className="text-2xl font-extrabold text-slate-900">{inr(total)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{cabin.toLowerCase()} · baggage included as shown</p>
                </div>
                {!user ? (
                  <Link href={`/login?next=/travel/flight/${id}?date=${date}&cabin=${cabin}&passengers=${paxCount}`}>
                    <Button block variant="secondary" className="mt-4">Sign in to book</Button>
                  </Link>
                ) : (
                  <Button block className="mt-4" onClick={submit} loading={book.isPending}>
                    Continue to payment <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
                <p className="mt-3 flex items-start gap-1.5 text-center text-[11px] leading-relaxed text-slate-400">
                  <Info className="h-3 w-3 shrink-0" /> Fare is held 15 minutes; the booking confirms only after verified payment.
                </p>
              </Card>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

export default function FlightDetailPage() {
  return (
    <Suspense>
      <FlightDetailInner />
    </Suspense>
  );
}
