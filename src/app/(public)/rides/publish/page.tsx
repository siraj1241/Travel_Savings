"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  Car, MapPin, CalendarDays, Clock, Users, IndianRupee, SlidersHorizontal, ClipboardCheck, Plus, Trash2, Check, ChevronLeft, ChevronRight, Info,
} from "lucide-react";
import { api } from "@/lib/api-client";
import type { RideEntity } from "@/server/db/store";
import { useAuthStore } from "@/store/auth-store";
import { CITIES } from "@/constants/geo";
import { inr, todayISO, dateAhead } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { CityInput, Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

/**
 * Publish-a-ride wizard — 5 steps exactly as specified:
 * route → travel/vehicle → seats/price → preferences → review & publish.
 */

const STEPS = [
  { title: "Route details", icon: MapPin },
  { title: "Travel & vehicle", icon: CalendarDays },
  { title: "Seats & price", icon: Users },
  { title: "Preferences", icon: SlidersHorizontal },
  { title: "Review & publish", icon: ClipboardCheck },
];

interface WizardState {
  from: string;
  to: string;
  stops: { name: string; kind: "PICKUP" | "STOP" | "DROP"; minutesFromStart: string }[];
  date: string;
  departureTime: string;
  durationMinutes: string;
  distanceKm: string;
  vehicle: { make: string; model: string; color: string; plate: string; type: "Hatchback" | "Sedan" | "SUV" | "MUV" | "Luxury"; ac: boolean };
  seatsTotal: string;
  pricePerSeat: string;
  maxBackpacksPerSeat: number;
  preferences: { smoking: boolean; pets: boolean; music: boolean; chatty: "QUIET" | "NORMAL" | "CHATTY"; luggage: "SMALL" | "MEDIUM" | "LARGE"; instantBooking: boolean; additionalInstructions: string };
}

const initial: WizardState = {
  from: "",
  to: "",
  stops: [],
  date: dateAhead(1),
  departureTime: "07:00",
  durationMinutes: "240",
  distanceKm: "300",
  vehicle: { make: "", model: "", color: "", plate: "", type: "Hatchback", ac: true },
  seatsTotal: "3",
  pricePerSeat: "500",
  maxBackpacksPerSeat: 2,
  preferences: { smoking: false, pets: false, music: true, chatty: "NORMAL", luggage: "MEDIUM", instantBooking: true, additionalInstructions: "" },
};

function PublishInner() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [w, setW] = useState<WizardState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const publish = useMutation({
    mutationFn: (asDraft: boolean) =>
      api.post<{ ride: RideEntity }>(`/rides${asDraft ? "?draft=true" : ""}`, {
        from: w.from,
        to: w.to,
        date: w.date,
        departureTime: w.departureTime,
        durationMinutes: Number(w.durationMinutes),
        distanceKm: Number(w.distanceKm),
        seatsTotal: Number(w.seatsTotal),
        pricePerSeat: Number(w.pricePerSeat),
        stops: w.stops.map((s) => ({ name: s.name, kind: s.kind, minutesFromStart: Number(s.minutesFromStart) })),
        vehicle: w.vehicle,
        preferences: { ...w.preferences, additionalInstructions: w.preferences.additionalInstructions || null },
      }),
    onSuccess: (_data, asDraft) => {
      toast.success(asDraft ? "Draft saved" : "Ride published 🚗", asDraft ? "Finish it any time from your dashboard." : "Passengers can now find and book your ride.");
      router.push("/dashboard/published-rides");
    },
    onError: (err) => toast.error("Could not save ride", err instanceof Error ? err.message : undefined),
  });

  function validateStep(): boolean {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (w.from.trim().length < 2) e.from = "Starting location is required";
      if (w.to.trim().length < 2) e.to = "Destination is required";
      if (w.from && w.from.toLowerCase() === w.to.toLowerCase()) e.to = "Origin and destination must differ";
    }
    if (step === 1) {
      if (w.date < todayISO()) e.date = "Travel date cannot be in the past";
      if (!w.departureTime) e.departureTime = "Departure time is required";
      if (Number(w.durationMinutes) < 15) e.durationMinutes = "At least 15 minutes";
      if (Number(w.distanceKm) < 1) e.distanceKm = "Distance is required";
      if (w.vehicle.make.trim().length < 2) e.make = "Vehicle make is required";
      if (!w.vehicle.model.trim()) e.model = "Vehicle model is required";
      if (w.vehicle.plate.trim().length < 4) e.plate = "Plate is required";
    }
    if (step === 2) {
      const seats = Number(w.seatsTotal);
      if (seats < 1 || seats > 6) e.seatsTotal = "1–6 seats";
      const price = Number(w.pricePerSeat);
      if (price < 50 || price > 10000) e.pricePerSeat = "₹50 – ₹10,000";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (!validateStep()) return;
    setStep((s) => Math.min(s + 1, 4));
  }

  const estArrival = (() => {
    const [h, m] = w.departureTime.split(":").map(Number);
    const total = ((h * 60 + m + Number(w.durationMinutes)) % 1440 + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  })();

  return (
    <div className="container-app max-w-3xl py-6">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <Car className="h-6 w-6 text-accent-500" /> Publish a ride
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {user?.phoneVerified ? "Keep 100% of the seat price — we charge zero commission." : "Verify your phone number from your profile before publishing."}
        </p>
      </div>

      {/* Stepper */}
      <ol className="mb-6 flex items-center" aria-label="Wizard progress">
        {STEPS.map((s, i) => (
          <li key={s.title} className={clsx("flex items-center", i < STEPS.length - 1 && "flex-1")}>
            <button
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              aria-current={i === step ? "step" : undefined}
              className={clsx(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all",
                i < step && "border-brand-600 bg-brand-600 text-white",
                i === step && "border-brand-600 bg-white text-brand-600 ring-4 ring-brand-100",
                i > step && "border-slate-200 bg-white text-slate-300",
              )}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </button>
            <span className={clsx("ml-2 hidden text-xs font-semibold sm:block", i === step ? "text-slate-800" : "text-slate-400")}>{s.title}</span>
            {i < STEPS.length - 1 && <div className={clsx("mx-3 h-0.5 flex-1 rounded", i < step ? "bg-brand-600" : "bg-slate-200")} aria-hidden />}
          </li>
        ))}
      </ol>

      <Card className="p-5 sm:p-6">
        {/* STEP 1 — Route */}
        {step === 0 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-sm font-bold text-slate-900">Where are you driving?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <CityInput label="Starting location" listId="pub-from" options={CITIES.map((c) => c.name)} placeholder="e.g. Bangalore" error={errors.from} value={w.from} onChange={(e) => setW({ ...w, from: e.target.value })} />
              <CityInput label="Destination" listId="pub-to" options={CITIES.map((c) => c.name)} placeholder="e.g. Chennai" error={errors.to} value={w.to} onChange={(e) => setW({ ...w, to: e.target.value })} />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="label !mb-0">Pickup points, stops &amp; drops</p>
                <button
                  onClick={() => setW({ ...w, stops: [...w.stops, { name: "", kind: "PICKUP", minutesFromStart: "30" }] })}
                  className="flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add point
                </button>
              </div>
              {w.stops.length === 0 && (
                <p className="mt-2 rounded-xl border border-dashed border-slate-300 p-3 text-xs leading-relaxed text-slate-400">
                  Optional but powerful — riders filter by pickup points like “Silk Board” or “Vellore bypass”.
                </p>
              )}
              <div className="mt-2 space-y-2">
                {w.stops.map((s, i) => (
                  <div key={i} className="flex flex-wrap gap-2">
                    <input
                      placeholder="Point name"
                      aria-label={`Stop ${i + 1} name`}
                      className="input-base flex-1"
                      value={s.name}
                      onChange={(e) => setW({ ...w, stops: w.stops.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
                    />
                    <select
                      aria-label={`Stop ${i + 1} type`}
                      className="input-base w-32 bg-slate-50"
                      value={s.kind}
                      onChange={(e) => setW({ ...w, stops: w.stops.map((x, j) => (j === i ? { ...x, kind: e.target.value as WizardState["stops"][number]["kind"] } : x)) })}
                    >
                      <option value="PICKUP">Pickup</option>
                      <option value="STOP">Break stop</option>
                      <option value="DROP">Drop-off</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      aria-label={`Stop ${i + 1} minutes from start`}
                      className="input-base w-28"
                      value={s.minutesFromStart}
                      onChange={(e) => setW({ ...w, stops: w.stops.map((x, j) => (j === i ? { ...x, minutesFromStart: e.target.value } : x)) })}
                    />
                    <button
                      onClick={() => setW({ ...w, stops: w.stops.filter((_, j) => j !== i) })}
                      aria-label={`Remove stop ${i + 1}`}
                      className="rounded-xl p-2.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 — Travel & vehicle */}
        {step === 1 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-sm font-bold text-slate-900">When, how long, and what you drive</h2>
            <div className="grid gap-4 sm:grid-cols-4">
              <CityInput label="Travel date" type="date" min={todayISO()} error={errors.date} value={w.date} onChange={(e) => setW({ ...w, date: e.target.value })} />
              <CityInput label="Departure" type="time" error={errors.departureTime} value={w.departureTime} onChange={(e) => setW({ ...w, departureTime: e.target.value })} />
              <Input label="Trip minutes" type="number" min={15} error={errors.durationMinutes} hint={`Arrives ~${estArrival}`} value={w.durationMinutes} onChange={(e) => setW({ ...w, durationMinutes: e.target.value })} />
              <Input label="Distance (km)" type="number" min={1} error={errors.distanceKm} value={w.distanceKm} onChange={(e) => setW({ ...w, distanceKm: e.target.value })} />
            </div>
            <div className="border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">Vehicle information</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Make" placeholder="Maruti / Honda…" error={errors.make} value={w.vehicle.make} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, make: e.target.value } })} />
                <Input label="Model" placeholder="Swift / City…" error={errors.model} value={w.vehicle.model} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, model: e.target.value } })} />
                <Input label="Colour" placeholder="White" value={w.vehicle.color} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, color: e.target.value } })} />
                <Input label="Plate number" placeholder="KA 05 MJ 4521" error={errors.plate} value={w.vehicle.plate} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, plate: e.target.value } })} />
                <Select label="Body type" value={w.vehicle.type} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, type: e.target.value as WizardState["vehicle"]["type"] } })}>
                  {["Hatchback", "Sedan", "SUV", "MUV", "Luxury"].map((t) => <option key={t}>{t}</option>)}
                </Select>
                <label className="mt-6 flex items-center gap-2.5 text-sm font-semibold text-slate-700">
                  <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={w.vehicle.ac} onChange={(e) => setW({ ...w, vehicle: { ...w.vehicle, ac: e.target.checked } })} />
                  Air-conditioned
                </label>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — Seats & price */}
        {step === 2 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-sm font-bold text-slate-900">Offer your seats</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Seats offered" type="number" min={1} max={6} error={errors.seatsTotal} value={w.seatsTotal} onChange={(e) => setW({ ...w, seatsTotal: e.target.value })} />
              <Input label="Price per seat (₹)" type="number" min={50} error={errors.pricePerSeat} value={w.pricePerSeat} onChange={(e) => setW({ ...w, pricePerSeat: e.target.value })} />
              <Select label="Bags per seat" value={String(w.maxBackpacksPerSeat)} onChange={(e) => setW({ ...w, maxBackpacksPerSeat: Number(e.target.value) })}>
                {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} bag{n !== 1 ? "s" : ""}</option>)}
              </Select>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <IndianRupee className="h-5 w-5" />
              <p>
                You keep <strong>100%</strong> of every seat — {w.seatsTotal || 0} × {inr(Number(w.pricePerSeat) || 0)} could earn you{" "}
                <strong>{inr((Number(w.seatsTotal) || 0) * (Number(w.pricePerSeat) || 0))}</strong> on this trip.
              </p>
            </div>
          </div>
        )}

        {/* STEP 4 — Preferences */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-sm font-bold text-slate-900">Set the ground rules</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle label="Smoking allowed" value={w.preferences.smoking} onChange={(v) => setW({ ...w, preferences: { ...w.preferences, smoking: v } })} />
              <Toggle label="Pets welcome" value={w.preferences.pets} onChange={(v) => setW({ ...w, preferences: { ...w.preferences, pets: v } })} />
              <Toggle label="Music on board" value={w.preferences.music} onChange={(v) => setW({ ...w, preferences: { ...w.preferences, music: v } })} />
              <Toggle label="Instant booking" value={w.preferences.instantBooking} onChange={(v) => setW({ ...w, preferences: { ...w.preferences, instantBooking: v } })} hint={w.preferences.instantBooking ? "Seats confirm on payment" : "You approve each request"} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Conversation" value={w.preferences.chatty} onChange={(e) => setW({ ...w, preferences: { ...w.preferences, chatty: e.target.value as WizardState["preferences"]["chatty"] } })}>
                <option value="QUIET">I prefer a quiet ride</option>
                <option value="NORMAL">Happy to chat a bit</option>
                <option value="CHATTY">Chatty — road trips are social!</option>
              </Select>
              <Select label="Luggage size" value={w.preferences.luggage} onChange={(e) => setW({ ...w, preferences: { ...w.preferences, luggage: e.target.value as WizardState["preferences"]["luggage"] } })}>
                <option value="SMALL">Small — backpacks only</option>
                <option value="MEDIUM">Medium — one suitcase each</option>
                <option value="LARGE">Large — generous boot space</option>
              </Select>
            </div>
            <Textarea label="Additional instructions" placeholder="e.g. Please be at the pickup 5 minutes early; scenic route stops on request…" value={w.preferences.additionalInstructions} onChange={(e) => setW({ ...w, preferences: { ...w.preferences, additionalInstructions: e.target.value } })} />
          </div>
        )}

        {/* STEP 5 — Review */}
        {step === 4 && (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-sm font-bold text-slate-900">Review everything &amp; go live</h2>
            <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <Row k="Route" v={`${w.from} → ${w.to}`} />
              <Row k="Date & departure" v={`${w.date} at ${w.departureTime}`} />
              <Row k="Arrival (est.)" v={estArrival} />
              <Row k="Vehicle" v={`${w.vehicle.make} ${w.vehicle.model} · ${w.vehicle.type}${w.vehicle.ac ? " · AC" : ""}`} />
              <Row k="Plate" v={w.vehicle.plate || "—"} />
              <Row k="Distance" v={`${w.distanceKm} km`} />
              <Row k="Seats" v={`${w.seatsTotal} offered · ${inr(Number(w.pricePerSeat))} each`} />
              <Row k="Booking mode" v={w.preferences.instantBooking ? "Instant booking" : "Driver approval"} />
              <Row k="Luggage" v={`${w.preferences.luggage} · ${w.maxBackpacksPerSeat} bag(s)/seat`} />
              <Row k="Rules" v={`${w.preferences.smoking ? "Smoking OK" : "No smoking"} · ${w.preferences.pets ? "Pets OK" : "No pets"} · ${w.preferences.music ? "Music" : "Quiet"}`} />
              {w.stops.length > 0 && <Row k="Stops" v={w.stops.map((s) => s.name).join(", ")} />}
              {w.preferences.additionalInstructions && <Row k="Instructions" v={w.preferences.additionalInstructions} />}
            </dl>
            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              Publishing makes the ride searchable immediately. You can edit, cancel or mark it complete from
              Dashboard → Published rides.
            </p>
          </div>
        )}

        {/* Nav */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <Button variant="ghost" size="sm" onClick={() => setStep((s) => Math.max(s - 1, 0))} disabled={step === 0}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex gap-2.5">
            {step < 4 ? (
              <Button size="sm" onClick={next}>
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={() => publish.mutate(true)} loading={publish.isPending}>
                  Save as draft
                </Button>
                <Button size="sm" variant="accent" onClick={() => publish.mutate(false)} loading={publish.isPending}>
                  <Check className="h-4 w-4" /> Publish ride
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className={clsx("flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 p-3.5 transition-all", value ? "border-brand-500 bg-brand-50/50" : "border-slate-200")}>
      <span>
        <span className="block text-sm font-bold text-slate-800">{label}</span>
        {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
      </span>
      <span className={clsx("relative h-6 w-11 rounded-full transition-colors", value ? "bg-brand-600" : "bg-slate-300")} aria-hidden>
        <input type="checkbox" className="sr-only" checked={value} onChange={(e) => onChange(e.target.checked)} />
        <span className={clsx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", value ? "left-[22px]" : "left-0.5")} />
      </span>
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="font-medium text-slate-400">{k}</dt>
      <dd className="mt-0.5 font-semibold text-slate-800">{v}</dd>
    </div>
  );
}

export default function PublishRidePage() {
  return (
    <Suspense>
      <PublishInner />
    </Suspense>
  );
}
