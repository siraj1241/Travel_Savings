"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TrainFront, Info, ArrowRight, UtensilsCrossed, Clock } from "lucide-react";
import { api } from "@/lib/api-client";
import type { TrainDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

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

  if (isError) return <div className="container-app py-10"><ErrorState message="Train not found for this date." onRetry={() => refetch()} /></div>;

  return (
    <div className="container-app py-6">
      {isLoading || !train ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <div className="card mb-5 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <TrainFront className="h-5 w-5 text-brand-600" /> {train.name} <span className="text-slate-400">#{train.number}</span>
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  {prettyDate(date)} · {prettyTime(train.departureTime)} ({train.fromCode}) → {prettyTime(train.arrivalTime)} ({train.toCode}) · {durationLabel(train.durationMinutes)}
                </p>
              </div>
              <div className="flex gap-2">
                {train.pantry && <Badge variant="neutral" className="!bg-slate-50"><UtensilsCrossed className="h-3 w-3 text-slate-400" /> Pantry car</Badge>}
                <Badge variant="info" className="!bg-emerald-50 !text-emerald-700"><Clock className="h-3 w-3" /> {train.onTimeRating}% on-time</Badge>
              </div>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800" role="note">
            <p className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" />
              <strong>Indicative availability.</strong> Bookings show CNF / RAC / WL honestly. Seats are allotted at charting; refunds follow the railway provider&apos;s rules.</p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="space-y-5">
              {/* Class selection */}
              <Card>
                <h2 className="mb-4 text-sm font-bold text-slate-900">Choose your class</h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {train.classes.map((c) => (
                    <button
                      key={c.code}
                      onClick={() => c.availability !== "NOT_AVAILABLE" && setClassCode(c.code)}
                      disabled={c.availability === "NOT_AVAILABLE"}
                      aria-pressed={classCode === c.code}
                      className={clsx(
                        "rounded-xl border-2 p-3.5 text-left transition-all",
                        classCode === c.code ? "border-brand-500 bg-brand-50 ring-1 ring-brand-200" : "border-slate-200 hover:border-brand-300",
                        c.availability === "NOT_AVAILABLE" && "cursor-not-allowed opacity-50",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800">{c.name}</p>
                        <StatusBadge status={c.availability} />
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-slate-900">{inr(c.fare)} <span className="text-[11px] font-normal text-slate-400">per passenger</span></p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {c.availability === "AVAILABLE" ? `${c.availableSeats} seats open` : c.availability === "RAC" ? "RAC — confirmed on cancellation" : c.availability === "WAITLIST" ? "Waitlist position after RAC" : "Fully booked"}
                      </p>
                    </button>
                  ))}
                </div>
                {errors.classCode && <p className="field-error mt-3" role="alert"><Info className="h-3.5 w-3.5" /> {errors.classCode}</p>}
              </Card>

              {/* Passengers */}
              <Card>
                <h2 className="mb-4 text-sm font-bold text-slate-900">Passenger details</h2>
                <div className="space-y-4">
                  {rows.map((r, i) => (
                    <div key={i} className="rounded-xl border border-slate-100 p-3.5">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">Passenger {i + 1}</p>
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
              <Card>
                <h2 className="mb-3 text-sm font-bold text-slate-900">Route &amp; timings</h2>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-96 text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400">
                        <th className="pb-2 font-semibold">Station</th>
                        <th className="pb-2 font-semibold">Arrives</th>
                        <th className="pb-2 font-semibold">Departs</th>
                        <th className="pb-2 font-semibold">Km</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {train.route.map((s) => (
                        <tr key={s.code}>
                          <td className="py-2.5 font-semibold text-slate-700">{s.code} · {s.name}</td>
                          <td className="py-2.5 text-slate-500">{s.arrival === "-" ? "—" : s.arrival}</td>
                          <td className="py-2.5 text-slate-500">{s.departure === "-" ? "—" : s.departure}</td>
                          <td className="py-2.5 text-slate-500">{s.km}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* Summary */}
            <aside className="h-fit lg:sticky lg:top-20">
              <Card className="border-brand-200">
                <h2 className="text-sm font-bold text-slate-900">Booking summary</h2>
                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between"><dt className="text-slate-500">Train</dt><dd className="font-semibold text-slate-800">#{train.number} {train.name}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Class</dt><dd className="font-semibold text-slate-800">{classCode || "—"}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Passengers</dt><dd className="font-semibold text-slate-800">{rows.length}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Date</dt><dd className="font-semibold text-slate-800">{prettyDate(date)}</dd></div>
                </dl>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-slate-700">Total</span>
                    <span className="text-2xl font-extrabold text-slate-900">{inr(total)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Indicative fare · confirmed at charting</p>
                </div>
                {!user ? (
                  <Link href={`/login?next=/travel/train/${id}?date=${date}&passengers=${passengersCount}`}>
                    <Button block variant="secondary" className="mt-4">Sign in to book</Button>
                  </Link>
                ) : (
                  <Button block className="mt-4" onClick={submit} loading={book.isPending}>
                    Continue to payment <ArrowRight className="h-4 w-4" />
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
