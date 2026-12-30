"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bus, TrainFront, Plane, Car, Search, Users, CalendarDays, Minus, Plus, ArrowLeftRight } from "lucide-react";
import { clsx } from "clsx";
import { todayISO, dateAhead } from "@/lib/format";
import { useGeo } from "@/lib/use-geo";

/**
 * The Meel search card — reference screenshot: four semicircle mode stones
 * (Bus green · Train blue · Flight coral · Car ride yellow, the active one
 * taller) rise out of a big white rounded card that holds From / To with a
 * swap handle, the journey date, a passenger stepper and the yellow
 * "Search <mode>" button in a single row.
 */

type Mode = "bus" | "train" | "flight" | "ride";

const TABS: { id: Mode; label: string; icon: typeof Bus; color: string }[] = [
  { id: "bus", label: "Bus", icon: Bus, color: "#2f9e50" },
  { id: "train", label: "Train", icon: TrainFront, color: "#4a8cf0" },
  { id: "flight", label: "Flight", icon: Plane, color: "#e2604b" },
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

/** Reference stepper — minus / bold count / plus inside the field. */
function Counter({ value, onChange, max = 6, min = 1, label }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string }) {
  return (
    <div
      className="flex h-[52px] items-center justify-between rounded-field border border-[#d9dce0] bg-white px-1.5"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(value - 1, min))}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-40"
        disabled={value <= min}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="num flex items-center gap-1 text-[17px] font-bold text-ink">
        <Users className="h-3.5 w-3.5 text-ink-faint" /> {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(Math.min(value + 1, max))}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-40"
        disabled={value >= max}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Field wrapper matching the reference card: small gray label, tall input. */
function CardField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <span className="mb-1 block text-[13px] font-semibold text-[#8a8f94]">{label}</span>
      {children}
    </div>
  );
}

const inputCls = "h-[52px] w-full rounded-field border border-[#d9dce0] bg-white px-3.5 text-[16px] font-bold text-ink transition-colors placeholder:font-medium placeholder:text-ink-faint focus:border-honey-400 focus:outline-none";

export function SearchWidget({ initialMode = "bus" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const router = useRouter();
  const geo = useGeo();

  const bus = useForm<z.infer<typeof busSchema>>({ resolver: zodResolver(busSchema), defaultValues: { from: "Bengaluru", to: "Chennai", date: dateAhead(1), passengers: 1 } });
  const train = useForm<z.infer<typeof trainSchema>>({ resolver: zodResolver(trainSchema), defaultValues: { from: "Bengaluru", to: "Chennai", date: dateAhead(1), classCode: "ALL", passengers: 1 } });
  const flight = useForm<z.infer<typeof flightSchema>>({ resolver: zodResolver(flightSchema), defaultValues: { from: "Bengaluru", to: "Delhi", departDate: dateAhead(3), trip: "oneway", passengers: 1, cabin: "ECONOMY" } });
  const ride = useForm<z.infer<typeof rideSchema>>({ resolver: zodResolver(rideSchema), defaultValues: { from: "Bengaluru", to: "Coorg", date: dateAhead(1), seats: 1 } });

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
      className="absolute left-1/2 top-[46px] z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9dce0] bg-white text-ink shadow-card transition-colors hover:border-ink"
    >
      <ArrowLeftRight className="h-3.5 w-3.5" />
    </button>
  );

  /** Yellow reference CTA — label carries the mode. */
  const SearchButton = (
    <button
      type="submit"
      className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-honey-400 px-6 text-[17px] font-extrabold tracking-tight text-ink shadow-card transition-all hover:bg-honey-300 active:translate-y-px lg:w-auto"
    >
      <Search className="h-[18px] w-[18px]" /> {BUTTON_LABEL[mode]}
    </button>
  );

  return (
    <div className="relative">
      {/* Mode stones — semicircle caps rising out of the card; active is taller */}
      <div role="tablist" aria-label="Travel mode" className="relative z-10 flex items-end gap-1 sm:gap-1.5">
        {TABS.map((t) => {
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setMode(t.id)}
              className="flex w-1/4 flex-col items-center bg-white sm:w-[128px] lg:w-[148px]"
            >
              {/* colored cap */}
              <span
                className={clsx(
                  "flex w-full items-end justify-center rounded-t-full transition-all duration-200",
                  active ? "h-[52px] sm:h-[60px]" : "h-[40px] sm:h-[46px]",
                )}
                style={{ backgroundColor: t.color }}
              >
                <t.icon className={clsx("mb-1.5 transition-transform", active ? "h-[22px] w-[22px]" : "h-[18px] w-[18px]")} />
              </span>
              {/* white body — flush with the card top */}
              <span
                className={clsx(
                  "w-full bg-white pb-1.5 pt-1 text-center text-[13px] font-bold text-ink transition-all sm:text-small",
                  active && "pb-2 pt-1.5",
                )}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* White search card */}
      <div className="relative rounded-3xl bg-white p-4 shadow-pop sm:p-5">
        {/* BUS */}
        {mode === "bus" && (
          <form onSubmit={bus.handleSubmit(goBus)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(150px,0.65fr)_minmax(150px,0.6fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 lg:col-span-1">
              <CardField label="From">
                <input list={geo.cities.length ? "dl-bus-from" : undefined} autoComplete="off" placeholder="City" aria-label="From city" className={inputCls} {...bus.register("from")} />
              </CardField>
              <CardField label="To">
                <input list={geo.cities.length ? "dl-bus-to" : undefined} autoComplete="off" placeholder="City" aria-label="To city" className={inputCls} {...bus.register("to")} />
              </CardField>
              {bus.formState.errors.from && <p className="mfield-error col-start-1">{bus.formState.errors.from.message}</p>}
              {bus.formState.errors.to && <p className="mfield-error col-start-2">{bus.formState.errors.to.message}</p>}
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(inputCls, "num")} {...bus.register("date")} />
            </CardField>
            <div>
              <CardField label="Passengers">
                <Counter label="passengers" value={bus.watch("passengers")} onChange={(n) => bus.setValue("passengers", n)} />
              </CardField>
            </div>
            <div className="col-span-2 mt-1 lg:col-span-1 lg:mt-0">{SearchButton}</div>
            {geo.cities.length > 0 && (
              <datalist id="dl-bus-from">
                {geo.cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            )}
            {geo.cities.length > 0 && (
              <datalist id="dl-bus-to">
                {geo.cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            )}
          </form>
        )}

        {/* TRAIN */}
        {mode === "train" && (
          <form onSubmit={train.handleSubmit(goTrain)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(140px,0.6fr)_minmax(140px,0.55fr)_minmax(140px,0.55fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 lg:col-span-1">
              <CardField label="From station">
                <input list="dl-tr-from" autoComplete="off" placeholder="City / station" aria-label="From station" className={inputCls} {...train.register("from")} />
              </CardField>
              <CardField label="To station">
                <input list="dl-tr-to" autoComplete="off" placeholder="City / station" aria-label="To station" className={inputCls} {...train.register("to")} />
              </CardField>
              {train.formState.errors.from && <p className="mfield-error col-start-1">{train.formState.errors.from.message}</p>}
              {train.formState.errors.to && <p className="mfield-error col-start-2">{train.formState.errors.to.message}</p>}
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(inputCls, "num")} {...train.register("date")} />
            </CardField>
            <CardField label="Class">
              <select aria-label="Travel class" className={inputCls} {...train.register("classCode")}>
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
              <Counter label="passengers" value={train.watch("passengers")} onChange={(n) => train.setValue("passengers", n)} />
            </CardField>
            <div className="col-span-2 mt-1 lg:col-span-1 lg:mt-0">{SearchButton}</div>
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
                  <input list="dl-fl-from" autoComplete="off" placeholder="City (code)" aria-label="From city" className={inputCls} {...flight.register("from")} />
                </CardField>
                <CardField label="To">
                  <input list="dl-fl-to" autoComplete="off" placeholder="City (code)" aria-label="To city" className={inputCls} {...flight.register("to")} />
                </CardField>
                {flight.formState.errors.from && <p className="mfield-error col-start-1">{flight.formState.errors.from.message}</p>}
                {flight.formState.errors.to && <p className="mfield-error col-start-2">{flight.formState.errors.to.message}</p>}
                {SwapButton}
              </div>
              <CardField label="Departure">
                <input type="date" min={dateMin} aria-label="Departure date" className={clsx(inputCls, "num")} {...flight.register("departDate")} />
              </CardField>
              <CardField label="Return">
                <input type="date" aria-label="Return date" disabled={flight.watch("trip") !== "roundtrip"} min={flight.watch("departDate")} className={clsx(inputCls, "num disabled:bg-paper-deep disabled:font-medium")} {...flight.register("returnDate")} />
              </CardField>
              <CardField label="Travellers">
                <select aria-label="Travellers" className={inputCls} {...flight.register("passengers", { valueAsNumber: true })}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} traveller{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </CardField>
              <CardField label="Cabin">
                <select aria-label="Cabin class" className={inputCls} {...flight.register("cabin")}>
                  <option value="ECONOMY">Economy</option>
                  <option value="PREMIUM_ECONOMY">Premium economy</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </CardField>
              <div className="col-span-2 mt-1 lg:col-span-1 lg:mt-0">{SearchButton}</div>
            </div>
          </form>
        )}

        {/* RIDE */}
        {mode === "ride" && (
          <form onSubmit={ride.handleSubmit(goRide)} className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-[1fr_1fr_minmax(150px,0.65fr)_minmax(150px,0.6fr)_auto] lg:items-end" noValidate>
            <div className="relative col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 lg:col-span-1">
              <CardField label="From">
                <input list="dl-ride-from" autoComplete="off" placeholder="Location" aria-label="From location" className={inputCls} {...ride.register("from")} />
              </CardField>
              <CardField label="To">
                <input list="dl-ride-to" autoComplete="off" placeholder="Location" aria-label="To location" className={inputCls} {...ride.register("to")} />
              </CardField>
              {ride.formState.errors.from && <p className="mfield-error col-start-1">{ride.formState.errors.from.message}</p>}
              {ride.formState.errors.to && <p className="mfield-error col-start-2">{ride.formState.errors.to.message}</p>}
              {SwapButton}
            </div>
            <CardField label="Journey date">
              <input type="date" min={dateMin} aria-label="Journey date" className={clsx(inputCls, "num")} {...ride.register("date")} />
            </CardField>
            <CardField label="Seats needed">
              <Counter label="seats" value={ride.watch("seats")} onChange={(n) => ride.setValue("seats", n)} />
            </CardField>
            <div className="col-span-2 mt-1 lg:col-span-1 lg:mt-0">{SearchButton}</div>
          </form>
        )}

        <p className="mt-3.5 flex items-center gap-2 text-tiny text-ink-faint">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          Train availability is indicative until charting · Car rides are 100% commission-free for drivers
        </p>
      </div>
    </div>
  );
}
