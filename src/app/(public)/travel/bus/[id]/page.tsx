"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Bus as BusIcon, Info, MapPin, ArrowRight, ArrowLeft, Star, Users } from "lucide-react";
import { api } from "@/lib/api-client";
import type { BusDetail, Booking } from "@/types";
import { inr, prettyTime, prettyDate, durationLabel, cityDisplay } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/ui/input";
import { Card, CardHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

  if (isError) return <div className="wrap msec"><ErrorState message="This bus is no longer available for the selected date." onRetry={() => refetch()} /></div>;

  return (
    <div className="wrap msec">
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
          <BusIcon className="h-6 w-6 shrink-0 text-honey-600" aria-hidden /> {bus?.operator.name ?? "Bus"}
        </h1>
        <p className="muted mt-1 text-small">
          {bus && (
            <>
              {cityDisplay(bus.from)} → {cityDisplay(bus.to)} · <span className="num">{prettyDate(date)}</span> ·{" "}
              <span className="num">{prettyTime(bus.departureTime)} → {prettyTime(bus.arrivalTime)}</span> ·{" "}
              <span className="num">{durationLabel(bus.durationMinutes)}</span>
            </>
          )}
        </p>
        {bus && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{bus.busType}</Badge>
            <Badge variant="neutral">
              <Star className="h-3 w-3 fill-honey-400 text-honey-400" aria-hidden /> <span className="num">{bus.operator.rating}</span>
            </Badge>
            <Badge variant={bus.seatsAvailable > 8 ? "success" : "warning"}>
              <Users className="h-3 w-3" aria-hidden /> <span className="num">{bus.seatsAvailable}</span> seats left
            </Badge>
          </div>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : bus ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            {/* Seat selection */}
            <Card className="p-5">
              <CardHead
                title="Choose your seats"
                action={<span className="num text-small font-bold text-ink-soft">{selected.length}/{passengers}</span>}
              />
              <div className="mt-4 overflow-x-auto scrollbar-thin">
                <div className="mx-auto flex w-fit gap-2 rounded-card border border-stone-line bg-paper-deep/50 p-3.5">
                  <div className="flex flex-col justify-end pr-1" aria-hidden>
                    <BusIcon className="h-5 w-5 text-ink-faint" />
                  </div>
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
                              "flex flex-col items-center justify-center border text-[9px] font-bold transition-all",
                              sleeper ? "h-10 w-14 rounded-field" : "h-12 w-12 rounded-field",
                              s.status === "OCCUPIED" && "cursor-not-allowed border-stone-line bg-stone-chip text-ink-faint",
                              s.status === "AVAILABLE" && !selected.includes(s.id) && (s.forLadies
                                ? "border-meel-rose/50 bg-meel-roseSoft text-meel-rose hover:border-meel-rose"
                                : "border-stone-dark bg-paper-card text-ink-soft hover:border-honey-500 hover:bg-honey-50"),
                              selected.includes(s.id) && "border-honey-500 bg-honey-400 text-ink",
                            )}
                          >
                            <span className="num">{s.number}</span>
                            {s.status === "AVAILABLE" && <span className="num text-[8px] font-medium opacity-70">₹{s.price}</span>}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-tiny text-ink-soft">
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-field border border-stone-dark bg-paper-card" aria-hidden /> Available</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-field border border-stone-line bg-stone-chip" aria-hidden /> Occupied</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-field border border-honey-500 bg-honey-400" aria-hidden /> Selected</span>
                <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-field border border-meel-rose/50 bg-meel-roseSoft" aria-hidden /> Ladies</span>
              </div>
              {errors.seats && (
                <p className="mfield-error mt-3" role="alert">
                  <Info className="h-3.5 w-3.5" aria-hidden /> {errors.seats}
                </p>
              )}
            </Card>

            {/* Boarding & dropping */}
            <Card className="p-5">
              <CardHead title="Boarding & dropping points" />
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
              <div className="mt-3 grid gap-1.5 text-small text-ink-soft">
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-honey-600" aria-hidden /> {bus.boardingPoints[0]?.address}</p>
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-meel-rose" aria-hidden /> {bus.droppingPoints[0]?.address}</p>
              </div>
            </Card>

            {/* Passenger info */}
            <Card className="p-5">
              <CardHead title="Passenger & contact information" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Passenger name" placeholder="As per ID" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} error={errors.name} />
                <Input label="Age" type="number" min={1} max={120} placeholder="e.g. 28" value={contact.age} onChange={(e) => setContact({ ...contact, age: e.target.value })} error={errors.age} />
                <Input label="Mobile" placeholder="+919812345678" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} error={errors.phone} hint="Ticket & travel updates" />
                <Input label="Email" type="email" placeholder="you@example.com" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} error={errors.email} hint="e-Ticket is sent here" />
              </div>
            </Card>
          </div>

          {/* Fare summary */}
          <aside className="h-fit lg:sticky lg:top-20">
            <Card className="p-5">
              <CardHead title="Fare summary" />
              <dl className="space-y-2.5 text-small">
                <FareRow label="Route">{cityDisplay(bus.from)} → {cityDisplay(bus.to)}</FareRow>
                <FareRow label="Date"><span className="num">{prettyDate(date)}</span></FareRow>
                <FareRow label="Seats">
                  {selected.length
                    ? <span className="num">{selected.map((sid) => bus.seats.find((s) => s.id === sid)!.number).join(", ")}</span>
                    : "—"}
                </FareRow>
                <FareRow label="Boarding">{boarding || "—"}</FareRow>
              </dl>
              <div className="mt-4 border-t-2 border-stone-dark pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-h4 font-bold text-ink">Total</span>
                  <span className="num text-h3 font-extrabold text-ink">{inr(total)}</span>
                </div>
                <p className="mt-1 text-tiny text-ink-faint">
                  <span className="num">{selected.length}</span> seat{selected.length !== 1 ? "s" : ""} × live fare · taxes included
                </p>
              </div>
              {!user ? (
                <Link href={`/login?next=/travel/bus/${id}?date=${date}&passengers=${passengers}`}>
                  <Button block size="lg" variant="out" className="mt-4">Sign in to book</Button>
                </Link>
              ) : (
                <Button block size="lg" variant="pri" className="mt-4" onClick={submit} loading={book.isPending}>
                  Continue to booking <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              )}
              <p className="mt-3 text-center text-tiny leading-relaxed text-ink-faint">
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
