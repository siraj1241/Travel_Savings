"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plane, Briefcase, Info, ArrowRight, ArrowLeft, ArrowUp, X } from "lucide-react";
import { api } from "@/lib/api-client";
import type { FlightDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel, cityDisplay } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card, CardHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

/** Fare-summary row — muted label left, dotted leader, value right. */
function FareRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="muted shrink-0">{label}</dt>
      <span className="flex-1 border-b border-dotted border-stone-dark/60" aria-hidden />
      <dd className="shrink-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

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

  if (isError) return <div className="wrap msec"><ErrorState message="This flight is no longer available." onRetry={() => refetch()} /></div>;

  return (
    <div className="wrap msec">
      {isLoading || !flight ? (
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
              <Plane className="h-6 w-6 shrink-0 text-honey-600" aria-hidden /> {flight.airline}{" "}
              <span className="num text-h3 font-bold text-ink-faint">{flight.flightNumber}</span>
            </h1>
            <p className="muted mt-1 text-small">
              <span className="num">{prettyDate(date)}</span> · {cityDisplay(flight.from)} (<span className="num">{flight.fromCode}</span>){" "}
              <span className="num">{prettyTime(flight.departureTime)}</span> → {cityDisplay(flight.to)} (<span className="num">{flight.toCode}</span>){" "}
              <span className="num">{prettyTime(flight.arrivalTime)}</span> · <span className="num">{durationLabel(flight.durationMinutes)}</span> · {cabin.toLowerCase()}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="neutral">
                <Briefcase className="h-3 w-3" aria-hidden /> Cabin <span className="num">{flight.baggage.cabin}</span> · Check-in <span className="num">{flight.baggage.checkIn}</span>
              </Badge>
              <Badge variant={fare!.seatsLeft > 6 ? "success" : "warning"}>
                <span className="num">{fare!.seatsLeft}</span> left at this fare
              </Badge>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              {/* Seat selection */}
              <Card className="p-5">
                <CardHead
                  title="Seat selection"
                  action={
                    <div className="flex items-center gap-3">
                      {seats.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSeats([])}
                          className="flex items-center gap-1 text-small font-semibold text-ink-faint transition-colors hover:text-meel-rose"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden /> Clear
                        </button>
                      )}
                      <span className="num text-small font-bold text-ink-soft">{seats.length}/{rows.length}</span>
                    </div>
                  }
                />
                {flight.seats ? (
                  <>
                    <div className="mt-2 overflow-x-auto scrollbar-thin">
                      <div className="mx-auto w-fit rounded-card border border-stone-line bg-paper-deep/50 p-4">
                        <p className="mb-3 flex items-center justify-center gap-1.5 text-small font-semibold text-ink-faint" aria-hidden>
                          <Plane className="h-4 w-4 rotate-90" /> nose <ArrowUp className="h-3 w-3" />
                        </p>
                        <div className="space-y-1.5">
                          {Array.from(new Set(flight.seats.map((s) => s.row))).map((rowNum) => (
                            <div key={rowNum} className="flex items-center gap-1.5">
                              <span className="num w-6 text-right text-[10px] font-bold text-ink-faint">{rowNum}</span>
                              {flight.seats!.filter((s) => s.row === rowNum).map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => s.status !== "OCCUPIED" && toggleSeat(s.number)}
                                  disabled={s.status === "OCCUPIED"}
                                  aria-label={`Seat ${s.number}${s.legroom ? ", extra legroom" : ""}${s.window ? ", window" : ""}, ₹${s.extraFee} fee`}
                                  aria-pressed={seats.includes(s.number)}
                                  className={clsx(
                                    "h-8 w-8 rounded-field border text-[9px] font-bold transition-all",
                                    s.status === "OCCUPIED" && "cursor-not-allowed border-stone-line bg-stone-chip text-ink-faint",
                                    s.status === "AVAILABLE" && s.extraFee === 0 && "border-stone-dark bg-paper-card text-ink-soft hover:border-honey-500 hover:bg-honey-50",
                                    s.status === "PREMIUM" && "border-honey-300 bg-honey-100 text-honey-800 hover:border-honey-500",
                                    seats.includes(s.number) && "border-honey-500 bg-honey-400 text-ink",
                                  )}
                                >
                                  <span className="num">{s.number}</span>
                                </button>
                              ))}
                              {rowNum === 12 && <span className="ml-2 text-[9px] font-bold text-meel-emerald" aria-hidden>← exit row</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3 text-tiny text-ink-soft">
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-field border border-stone-dark bg-paper-card" aria-hidden /> Standard</span>
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-field border border-honey-300 bg-honey-100" aria-hidden /> Premium (+fee)</span>
                      <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-field border border-stone-line bg-stone-chip" aria-hidden /> Taken</span>
                    </div>
                  </>
                ) : (
                  <p className="rounded-field border border-dashed border-stone-dark bg-paper-deep/40 p-4 text-small leading-relaxed text-ink-soft">
                    <strong>{flight.airline}</strong> assigns seats at check-in for this fare — seat selection isn&apos;t available yet.
                  </p>
                )}
              </Card>

              {/* Passengers */}
              <Card className="p-5">
                <CardHead title="Traveller details" />
                <div className="space-y-4">
                  {rows.map((r, i) => (
                    <div key={i} className="rounded-field border border-stone-line p-3.5">
                      <p className="mb-3 text-tiny font-bold uppercase tracking-wide text-ink-faint">
                        Traveller <span className="num">{i + 1}</span>
                      </p>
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

            {/* Fare summary */}
            <aside className="h-fit lg:sticky lg:top-20">
              <Card className="p-5">
                <CardHead title="Fare summary" />
                <dl className="space-y-2.5 text-small">
                  <FareRow label={<>Base fare × <span className="num">{rows.length}</span></>}>
                    <span className="num">{inr(fare!.base * rows.length)}</span>
                  </FareRow>
                  <FareRow label="Taxes & fees">
                    <span className="num">{inr(fare!.taxes * rows.length)}</span>
                  </FareRow>
                  {seatFee > 0 && (
                    <FareRow label={<>Seat fees (<span className="num">{seats.join(", ")}</span>)</>}>
                      <span className="num">{inr(seatFee)}</span>
                    </FareRow>
                  )}
                </dl>
                <div className="mt-4 border-t-2 border-stone-dark pt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-h4 font-bold text-ink">Total</span>
                    <span className="num text-h3 font-extrabold text-ink">{inr(total)}</span>
                  </div>
                  <p className="mt-1 text-tiny text-ink-faint">{cabin.toLowerCase()} · baggage included as shown</p>
                </div>
                {!user ? (
                  <Link href={`/login?next=/travel/flight/${id}?date=${date}&cabin=${cabin}&passengers=${paxCount}`}>
                    <Button block size="lg" variant="out" className="mt-4">Sign in to book</Button>
                  </Link>
                ) : (
                  <Button block size="lg" variant="pri" className="mt-4" onClick={submit} loading={book.isPending}>
                    Continue to booking <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                )}
                <p className="mt-3 flex items-start gap-1.5 text-tiny leading-relaxed text-ink-faint">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> Fare is held 15 minutes; the booking confirms only after verified payment.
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
