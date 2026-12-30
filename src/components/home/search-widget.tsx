"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bus, TrainFront, Plane, Car, Minus, Plus, ArrowLeftRight } from "lucide-react";
import { clsx } from "clsx";
import { todayISO, dateAhead } from "@/lib/format";
import { useGeo } from "@/lib/use-geo";

/**
 * The Meel search card — reference screenshot: four colored arch tabs
 * (Bus green · Train blue · Flight coral · Car ride yellow, active tallest)
 * rise flush out of a big white rounded card — no gaps, the white label
 * strips merge into the card top. Fields are single bordered boxes with
 * the label INSIDE above a bold value; a circular ⇄ handle straddles
 * From/To; the yellow "Search <mode>" button carries no icon.
 */

export type Mode = "bus" | "train" | "flight" | "ride";

const TABS: { id: Mode; label: string; icon: typeof Bus; color: string }[] = [
  { id: "bus", label: "Bus", icon: Bus, color: "#2e9e5b" },
  { id: "train", label: "Train", icon: TrainFront, color: "#3b82d6" },
  { id: "flight", label: "Flight", icon: Plane, color: "#e2703a" },
  { id: "ride", label: "Car ride", icon: Car, color: "#f5c518" },
];

const BUTTON_LABEL: Record<Mode, string> = {
  bus: "Search buses",
  train: "Search trains",
  flight: "Search flights",
  ride: "Search car rides",
};

const cityField = z.string().min(2, "Pick a city");

const busSchema = z.object({
  from: cityField,
  to: cityField,
  date: z.string().min(1, "Pick a date"),
  passengers: z.coerce.number().min(1).max(6),
});
const trainSchema = z.object({
  from: cityField,
  to: cityField,
  date: z.string().min(1),
  classCode: z.enum(["ALL", "SL", "3A", "2A", "1A", "CC", "2S", "EC"]),
  passengers: z.coerce.number().min(1).max(6),
});
const flightSchema = z.object({
  from: cityField,
  to: cityField,
  departDate: z.string().min(1),
  returnDate: z.string().optional(),
  trip: z.enum(["oneway", "roundtrip"]),
  passengers: z.coerce.number().min(1).max(6),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]),
});
const rideSchema = z.object({
  from: cityField,
  to: cityField,
  date: z.string().min(1),
  seats: z.coerce.number().min(1).max(6),
});

/** Reference field — label lives INSIDE the bordered box, above the value. */
function CardField({
  label,
  children,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex h-[68px] w-full flex-col justify-center gap-1 rounded-field border border-[#d9dce0] bg-white px-3.5 transition-colors focus-within:border-honey-400"
    >
      <span className="text-[12px] font-semibold leading-none text-[#8a8f94]">{label}</span>
      {children}
    </label>
  );
}

const innerInput =
  "w-full bg-transparent text-[16px] font-bold text-ink outline-none placeholder:font-medium placeholder:text-ink-faint";

/** Minus / bold count / plus row (no icons — reference shows none). */
function Stepper({ value, onChange, max = 6, min = 1, label }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string }) {
  return (
    <div className="flex items-center justify-between" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(value - 1, min))}
        className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-40"
        disabled={value <= min}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="num text-[16px] font-bold text-ink">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(Math.min(value + 1, max))}
        className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-40"
        disabled={value >= max}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function SearchWidget({
  mode: controlledMode,
  onModeChange,
  initialMode = "bus",
}: {
  /** Controlled mode — the Hero passes this so the background can follow the tab. */
  mode?: Mode;
  onModeChange?: (m: Mode) => void;
  initialMode?: Mode;
}) {
  const [internalMode, setInternalMode] = useState<Mode>(initialMode);
  const mode = controlledMode ?? internalMode;
  const setMode = (m: Mode) => (onModeChange ? onModeChange(m) : setInternalMode(m));
  const router = useRouter();
  const geo = useGeo();

  const bus = useForm<z.infer<typeof busSchema>>({ resolver: zodResolver(busSchema), defaultValues: { from: "", to: "", date: dateAhead(1), passengers: 1 } });
  const train = useForm<z.infer<typeof trainSchema>>({ resolver: zodResolver(trainSchema), defaultValues: { from: "", to: "", date: dateAhead(1), classCode: "ALL", passengers: 1 } });
  const flight = useForm<z.infer<typeof flightSchema>>({ resolver: zodResolver(flightSchema), defaultValues: { from: "", to: "", departDate: dateAhead(3), trip: "oneway", passengers: 1, cabin: "ECONOMY" } });
  const ride = useForm<z.infer<typeof rideSchema>>({ resolver: zodResolver(rideSchema), defaultValues: { from: "", to: "", date: dateAhead(1), seats: 1 } });

  function goBus(v: z.infer<typeof busSchema>) {
    router.push(`/search/bus?from=${encodeURIComponent(v.from)}&to=${encodeURIComponent(v.to)}&date=${v.date}&passengers=${v.passengers}`);
  }
  function goTrain(v: z.infer<typeof trainSchema>) {
    router.push(`/search/train?from=${encodeURIComponent(v.from)}&to=${encodeURIComponent(v.to)}&date=${v.date}&class=${v.classCode}&passengers=${v.passengers}`);
  }
  function goFlight(v: z.infer<typeof flightSchema>) {
    const params = new URLSearchParams({ from: v.from, to: v.to, departDate: v.departDate, trip: v.trip, cabin: v.cabin, passengers: String(v.passengers) });
    if (v.trip === "roundtrip" && v.returnDate) params.set("returnDate", v.returnDate);
    router.push(`/search/flight?${params}`);
  }
  function goRide(v: z.infer<typeof rideSchema>) {
    router.push(`/search/ride?from=${encodeURIComponent(v.from)}&to=${encodeURIComponent(v.to)}&date=${v.date}&seats=${v.seats}`);
  }

  const dateMin = todayISO();

  /** Swap From/To on the active tab. */
  function swapTab() {
    const pairs: Record<Mode, [string, string]> = {
      bus: [bus.getValues("from"), bus.getValues("to")],
      train: [train.getValues("from"), train.getValues("to")],
      flight: [flight.getValues("from"), flight.getValues("to")],
      ride: [ride.getValues("from"), ride.getValues("to")],
    };
    const [from, to] = pairs[mode];
    const apply: Record<Mode, () => void> = {
      bus: () => {
        bus.setValue("from", to, { shouldValidate: true });
        bus.setValue("to", from, { shouldValidate: true });
      },
      train: () => {
        train.setValue("from", to, { shouldValidate: true });
        train.setValue("to", from, { shouldValidate: true });
      },
      flight: () => {
        flight.setValue("from", to, { shouldValidate: true });
        flight.setValue("to", from, { shouldValidate: true });
      },
      ride: () => {
        ride.setValue("from", to, { shouldValidate: true });
        ride.setValue("to", from, { shouldValidate: true });
      },
    };
    apply[mode]();
  }

  /** The circular ⇄ handle straddling the From/To pair. */
  const SwapButton = (
    <button
      type="button"
      onClick={swapTab}
      aria-label="Swap origin and destination"
      className="absolute left-1/2 top-[34px] z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9dce0] bg-white text-ink shadow-card transition-colors hover:border-ink"
    >
      <ArrowLeftRight className="h-4 w-4" />
    </button>
  );

  /** Yellow reference CTA — text only, label carries the mode. */
  const SearchButton = (
    <button
      type="submit"
      className="flex h-[68px] w-full items-center justify-center rounded-[14px] bg-honey-400 px-6 text-[17px] font-extrabold tracking-tight text-ink shadow-card transition-all hover:bg-honey-300 active:translate-y-px lg:w-auto"
    >
      {BUTTON_LABEL[mode]}
    </button>
  );

  return (
    <div className="relative">
      {/* Mode stones — reference: discrete island chips sitting on the photo:
          colored arch + its own label chip, photo visible between stones and
          between the stones and the white card below. */}
      <div role="tablist" aria-label="Travel mode" className="relative z-10 flex items-end gap-2 sm:gap-3">
        {TABS.map((t) => {
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setMode(t.id)}
              className="flex w-1/4 flex-col items-center sm:w-[118px] lg:w-[132px]"
            >
              <span
                className={clsx(
                  "flex w-full items-end justify-center rounded-t-full transition-all duration-200",
                  active ? "h-[62px] sm:h-[72px]" : "h-[44px] sm:h-[52px]",
                )}
                style={{ backgroundColor: t.color }}
              >
                <t.icon className={clsx("mb-1.5 transition-transform", active ? "h-[22px] w-[22px]" : "h-[18px] w-[18px]")} />
              </span>
              <span
                className={clsx(
                  "w-full rounded-b-[12px] border border-t-0 pb-1.5 pt-1 text-center text-[13px] font-bold text-ink transition-all",
                  active ? "border-stone-line bg-white shadow-card pb-2" : "border-stone-line/70 bg-[#f4f4f2]",
                )}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* White search card — a separate rounded slab with photo above it */}
      <div className="relative mt-3 rounded-3xl bg-white p-4 shadow-pop sm:mt-3.5 sm:p-5">
        {/* BUS */}
        {mode === "bus" && (
          <form onSubmit={bus.handleSubmit(goBus)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(150px,0.65fr)_minmax(150px,0.6fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 lg:col-span-1">
              <CardField label="From">
                <input list={geo.cities.length ? "dl-bus-from" : undefined} autoComplete="off" placeholder="City" aria-label="From city" className={innerInput} {...bus.register("from")} />
              </CardField>
              <CardField label="To">
                <input list={geo.cities.length ? "dl-bus-to" : undefined} autoComplete="off" placeholder="City" aria-label="To city" className={innerInput} {...bus.register("to")} />
              </CardField>
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(innerInput, "num")} {...bus.register("date")} />
            </CardField>
            <CardField label="Passengers">
              <Stepper label="passengers" value={bus.watch("passengers")} onChange={(n) => bus.setValue("passengers", n)} />
            </CardField>
            <div className="col-span-2 lg:col-span-1">{SearchButton}</div>
            {bus.formState.errors.from && <p className="mfield-error col-span-1 col-start-1">{bus.formState.errors.from.message}</p>}
            {bus.formState.errors.to && <p className="mfield-error col-start-2">{bus.formState.errors.to.message}</p>}
            {bus.formState.errors.date && <p className="mfield-error">{bus.formState.errors.date.message}</p>}
            {geo.cities.length > 0 && (
              <>
                <datalist id="dl-bus-from">
                  {geo.cities.map((c) => <option key={c} value={c} />)}
                </datalist>
                <datalist id="dl-bus-to">
                  {geo.cities.map((c) => <option key={c} value={c} />)}
                </datalist>
              </>
            )}
          </form>
        )}

        {/* TRAIN */}
        {mode === "train" && (
          <form onSubmit={train.handleSubmit(goTrain)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(140px,0.6fr)_minmax(140px,0.55fr)_minmax(140px,0.55fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 lg:col-span-1">
              <CardField label="From station">
                <input list="dl-tr-from" autoComplete="off" placeholder="City" aria-label="From station" className={innerInput} {...train.register("from")} />
              </CardField>
              <CardField label="To station">
                <input list="dl-tr-to" autoComplete="off" placeholder="City" aria-label="To station" className={innerInput} {...train.register("to")} />
              </CardField>
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(innerInput, "num")} {...train.register("date")} />
            </CardField>
            <CardField label="Class">
              <select aria-label="Travel class" className={clsx(innerInput, "cursor-pointer")} {...train.register("classCode")}>
                <option value="ALL">All classes</option>
                <option value="SL">Sleeper (SL)</option>
                <option value="3A">AC 3 Tier (3A)</option>
                <option value="2A">AC 2 Tier (2A)</option>
                <option value="1A">First AC (1A)</option>
                <option value="CC">Chair Car (CC)</option>
                <option value="2S">Second Sitting (2S)</option>
                <option value="EC">Executive (EC)</option>
              </select>
            </CardField>
            <CardField label="Passengers">
              <Stepper label="passengers" value={train.watch("passengers")} onChange={(n) => train.setValue("passengers", n)} />
            </CardField>
            <div className="col-span-2 lg:col-span-1">{SearchButton}</div>
            {train.formState.errors.from && <p className="mfield-error col-span-1 col-start-1">{train.formState.errors.from.message}</p>}
            {train.formState.errors.to && <p className="mfield-error col-start-2">{train.formState.errors.to.message}</p>}
            <datalist id="dl-tr-from">
              {geo.cities.map((c) => <option key={c} value={c} />)}
            </datalist>
            <datalist id="dl-tr-to">
              {geo.cities.map((c) => <option key={c} value={c} />)}
            </datalist>
          </form>
        )}

        {/* FLIGHT */}
        {mode === "flight" && (
          <form onSubmit={flight.handleSubmit(goFlight)} className="space-y-4" noValidate>
            <div className="flex w-full max-w-xs rounded-field bg-paper-deep p-1 text-small font-bold">
              {(["oneway", "roundtrip"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => flight.setValue("trip", t)}
                  aria-pressed={flight.watch("trip") === t}
                  className={clsx("flex-1 rounded-field px-3 py-1.5 transition-all", flight.watch("trip") === t ? "bg-white text-ink shadow-card" : "text-ink-soft")}
                >
                  {t === "oneway" ? "One-way" : "Round-trip"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(130px,0.55fr)_minmax(130px,0.55fr)_minmax(130px,0.5fr)_minmax(130px,0.55fr)_auto] lg:items-end">
              <div className="relative col-span-2 grid grid-cols-2 gap-3 lg:col-span-1">
                <CardField label="From">
                  <input list="dl-fl-from" autoComplete="off" placeholder="City (code)" aria-label="From city" className={innerInput} {...flight.register("from")} />
                </CardField>
                <CardField label="To">
                  <input list="dl-fl-to" autoComplete="off" placeholder="City (code)" aria-label="To city" className={innerInput} {...flight.register("to")} />
                </CardField>
                {SwapButton}
              </div>
              <CardField label="Departure">
                <input type="date" min={dateMin} aria-label="Departure date" className={clsx(innerInput, "num")} {...flight.register("departDate")} />
              </CardField>
              <CardField label="Return">
                <input type="date" aria-label="Return date" disabled={flight.watch("trip") !== "roundtrip"} min={flight.watch("departDate")} className={clsx(innerInput, "num disabled:font-medium disabled:text-ink-faint")} {...flight.register("returnDate")} />
              </CardField>
              <CardField label="Travellers">
                <select aria-label="Travellers" className={clsx(innerInput, "cursor-pointer")} {...flight.register("passengers", { valueAsNumber: true })}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} traveller{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </CardField>
              <CardField label="Cabin">
                <select aria-label="Cabin class" className={clsx(innerInput, "cursor-pointer")} {...flight.register("cabin")}>
                  <option value="ECONOMY">Economy</option>
                  <option value="PREMIUM_ECONOMY">Premium economy</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </CardField>
              <div className="col-span-2 lg:col-span-1">{SearchButton}</div>
            </div>
            {flight.formState.errors.from && <p className="mfield-error">{flight.formState.errors.from.message}</p>}
            <datalist id="dl-fl-from">
              {geo.airportLabels.map((c) => <option key={c} value={c} />)}
            </datalist>
            <datalist id="dl-fl-to">
              {geo.airportLabels.map((c) => <option key={c} value={c} />)}
            </datalist>
          </form>
        )}

        {/* RIDE */}
        {mode === "ride" && (
          <form onSubmit={ride.handleSubmit(goRide)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(150px,0.65fr)_minmax(150px,0.6fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 lg:col-span-1">
              <CardField label="From">
                <input list="dl-ride-from" autoComplete="off" placeholder="Location" aria-label="From location" className={innerInput} {...ride.register("from")} />
              </CardField>
              <CardField label="To">
                <input list="dl-ride-to" autoComplete="off" placeholder="Location" aria-label="To location" className={innerInput} {...ride.register("to")} />
              </CardField>
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(innerInput, "num")} {...ride.register("date")} />
            </CardField>
            <CardField label="Seats needed">
              <Stepper label="seats" value={ride.watch("seats")} onChange={(n) => ride.setValue("seats", n)} />
            </CardField>
            <div className="col-span-2 lg:col-span-1">{SearchButton}</div>
            {ride.formState.errors.from && <p className="mfield-error col-span-1 col-start-1">{ride.formState.errors.from.message}</p>}
            {ride.formState.errors.to && <p className="mfield-error col-start-2">{ride.formState.errors.to.message}</p>}
            <datalist id="dl-ride-from">
              {geo.cities.map((c) => <option key={c} value={c} />)}
            </datalist>
            <datalist id="dl-ride-to">
              {geo.cities.map((c) => <option key={c} value={c} />)}
            </datalist>
          </form>
        )}
      </div>
    </div>
  );
}
