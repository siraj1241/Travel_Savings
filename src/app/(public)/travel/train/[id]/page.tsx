"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TrainFront, Info, ArrowRight, ArrowLeft, UtensilsCrossed, Clock } from "lucide-react";
import { api } from "@/lib/api-client";
import type { TrainDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel, cityDisplay } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card, CardHead } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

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

interface PassengerRow {
  name: string;
  age: string;
  gender: "MALE" | "FEMALE" | "OTHER";
}

function TrainDetailInner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const date = sp.get("date") ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const passengersCount = Number(sp.get("passengers") ?? 1);

  const [classCode, setClassCode] = useState("");
  const [rows, setRows] = useState<PassengerRow[]>(
    Array.from({ length: passengersCount }, (_, i) => ({ name: i === 0 ? user?.name ?? "" : "", age: "", gender: "MALE" })),
  );
  const [email, setEmail] = useState(user?.email ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: train, isLoading, isError, refetch } = useQuery({
    queryKey: ["train-detail", id, date],
    queryFn: () => api.get<TrainDetail>(`/trains/${id}?date=${date}`),
  });

  const total = useMemoTotal(train, classCode, rows.length);

  const book = useMutation({
    mutationFn: () =>
      api.post<{ booking: Booking }>("/bookings/train", {
        trainId: id,
        date,
        classCode,
        passengers: rows.map((r) => ({ name: r.name, age: Number(r.age), gender: r.gender })),
        contactEmail: email,
      }),
    onSuccess: (data) => {
      toast.success("Seats held for 15 minutes", "Availability confirms at charting — complete payment to lock your ticket.");
      router.push(`/booking/${data.booking.ref}`);
    },
    onError: (err) => {
      toast.error("Could not hold seats", err instanceof Error ? err.message : undefined);
      refetch();
    },
  });

  function submit() {
    const e: Record<string, string> = {};
    if (!classCode) e.classCode = "Pick a travel class";
    rows.forEach((r, i) => {
      if (r.name.trim().length < 2) e[`name${i}`] = "Name required";
      if (!r.age || Number(r.age) < 1) e[`age${i}`] = "Valid age required";
    });
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
    setErrors(e);
    if (Object.keys(e).length === 0) book.mutate();
  }

  if (isError) return <div className="wrap msec"><ErrorState message="Train not found for this date." onRetry={() => refetch()} /></div>;

  return (
    <div className="wrap msec">
      {isLoading || !train ? (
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
              <TrainFront className="h-6 w-6 shrink-0 text-honey-600" aria-hidden /> {train.name}{" "}
              <span className="num text-h3 font-bold text-ink-faint">#{train.number}</span>
            </h1>
            <p className="muted mt-1 text-small">
              <span className="num">{prettyDate(date)}</span> ·{" "}
              <span className="num">{prettyTime(train.departureTime)} ({train.fromCode})</span> →{" "}
              <span className="num">{prettyTime(train.arrivalTime)} ({train.toCode})</span> ·{" "}
              <span className="num">{durationLabel(train.durationMinutes)}</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {train.pantry && (
                <Badge variant="neutral"><UtensilsCrossed className="h-3 w-3" aria-hidden /> Pantry car</Badge>
              )}
              <Badge variant="success">
                <Clock className="h-3 w-3" aria-hidden /> <span className="num">{train.onTimeRating}%</span> on-time
              </Badge>
            </div>
          </div>

          {/* Indicative availability note */}
          <div className="mb-5 rounded-field border border-honey-200 bg-honey-50 p-3.5 text-small leading-relaxed text-honey-800" role="note">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-honey-600" aria-hidden />
              <span><strong>Indicative availability.</strong> Bookings show CNF / RAC / WL honestly. Seats are allotted at charting; refunds follow the railway provider&apos;s rules.</span>
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              {/* Class selection */}
              <Card flush>
                <div className="p-5 pb-0">
                  <CardHead title="Choose your class" />
                </div>
                <div className="divide-y divide-stone-line">
                  {train.classes.map((c) => (
                    <button
                      key={c.code}
                      onClick={() => c.availability !== "NOT_AVAILABLE" && setClassCode(c.code)}
                      disabled={c.availability === "NOT_AVAILABLE"}
                      aria-pressed={classCode === c.code}
                      className={clsx(
                        "flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition-colors",
                        classCode === c.code ? "bg-honey-50" : "hover:bg-honey-50/70",
                        c.availability === "NOT_AVAILABLE" && "cursor-not-allowed opacity-50",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-body font-bold text-ink">
                          {c.name} <span className="num text-small font-semibold text-ink-faint">{c.code}</span>
                        </span>
                        <span className="mt-0.5 block text-tiny text-ink-faint">
                          {c.availability === "AVAILABLE"
                            ? <><span className="num">{c.availableSeats}</span> seats open</>
                            : c.availability === "RAC"
                              ? "RAC — confirmed on cancellation"
                              : c.availability === "WAITLIST"
                                ? "Waitlist position after RAC"
                                : "Fully booked"}
                        </span>
                      </span>
                      <StatusBadge status={c.availability} />
                      <span className="num text-h3 text-ink">
                        {inr(c.fare)}
                        <span className="ml-1.5 text-tiny font-medium text-ink-faint">per passenger</span>
                      </span>
                    </button>
                  ))}
                </div>
                {errors.classCode && (
                  <p className="mfield-error px-5 pb-4 pt-3" role="alert">
                    <Info className="h-3.5 w-3.5" aria-hidden /> {errors.classCode}
                  </p>
                )}
              </Card>

              {/* Passengers */}
              <Card className="p-5">
                <CardHead title="Passenger details" />
                <div className="space-y-4">
                  {rows.map((r, i) => (
                    <div key={i} className="rounded-field border border-stone-line p-3.5">
                      <p className="mb-3 text-tiny font-bold uppercase tracking-wide text-ink-faint">
                        Passenger <span className="num">{i + 1}</span>
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Input label="Full name" placeholder="As per ID" value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} error={errors[`name${i}`]} />
                        <Input label="Age" type="number" min={1} max={120} value={r.age} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, age: e.target.value } : x)))} error={errors[`age${i}`]} />
                        <Select label="Gender" value={r.gender} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, gender: e.target.value as PassengerRow["gender"] } : x)))}>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 max-w-sm">
                  <Input label="Contact email" type="email" placeholder="Ticket & PNR updates" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
                </div>
              </Card>

              {/* Route table */}
              <Card className="p-5">
                <CardHead title="Route & timings" />
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-96 text-left text-small">
                    <thead>
                      <tr className="border-b border-stone-line text-ink-faint">
                        <th className="pb-2 font-semibold">Station</th>
                        <th className="pb-2 font-semibold">Arrives</th>
                        <th className="pb-2 font-semibold">Departs</th>
                        <th className="pb-2 font-semibold">Km</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-line">
                      {train.route.map((s) => (
                        <tr key={s.code}>
                          <td className="py-2.5 font-semibold text-ink"><span className="num">{s.code}</span> · {cityDisplay(s.name)}</td>
                          <td className="num py-2.5 text-ink-soft">{s.arrival === "-" ? "—" : s.arrival}</td>
                          <td className="num py-2.5 text-ink-soft">{s.departure === "-" ? "—" : s.departure}</td>
                          <td className="num py-2.5 text-ink-soft">{s.km}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* Fare summary */}
            <aside className="h-fit lg:sticky lg:top-20">
              <Card className="p-5">
                <CardHead title="Fare summary" />
                <dl className="space-y-2.5 text-small">
                  <FareRow label="Train"><span className="num">#{train.number}</span> {train.name}</FareRow>
                  <FareRow label="Class"><span className="num">{classCode || "—"}</span></FareRow>
                  <FareRow label="Passengers"><span className="num">{rows.length}</span></FareRow>
                  <FareRow label="Date"><span className="num">{prettyDate(date)}</span></FareRow>
                </dl>
                <div className="mt-4 border-t-2 border-stone-dark pt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-h4 font-bold text-ink">Total</span>
                    <span className="num text-h3 font-extrabold text-ink">{inr(total)}</span>
                  </div>
                  <p className="mt-1 text-tiny text-ink-faint">Indicative fare · confirmed at charting</p>
                </div>
                {!user ? (
                  <Link href={`/login?next=/travel/train/${id}?date=${date}&passengers=${passengersCount}`}>
                    <Button block size="lg" variant="out" className="mt-4">Sign in to book</Button>
                  </Link>
                ) : (
                  <Button block size="lg" variant="pri" className="mt-4" onClick={submit} loading={book.isPending}>
                    Continue to booking <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </Card>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function useMemoTotal(train: TrainDetail | undefined, classCode: string, passengers: number): number {
  const cls = train?.classes.find((c) => c.code === classCode);
  return cls ? cls.fare * passengers : 0;
}

export default function TrainDetailPage() {
  return (
    <Suspense>
      <TrainDetailInner />
    </Suspense>
  );
}
