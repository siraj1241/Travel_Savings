"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bus, TrainFront, Plane, Car, Search, Users, Minus, Plus, CalendarDays, ArrowLeftRight } from "lucide-react";
import { clsx } from "clsx";
import { todayISO, dateAhead } from "@/lib/format";
import { useGeo } from "@/lib/use-geo";
import { CityInput, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * The Meel search grid — reference .sgrid: From / To with a swap handle,
 * journey date, a passenger stepper and the honey Search button. Each tab
 * keeps its own schema and deep-links into the search pages.
 */

type Mode = "bus" | "train" | "flight" | "ride";

const TABS: { id: Mode; label: string; icon: typeof Bus }[] = [
  { id: "bus", label: "Bus", icon: Bus },
  { id: "train", label: "Train", icon: TrainFront },
  { id: "flight", label: "Flight", icon: Plane },
  { id: "ride", label: "Car ride", icon: Car },
];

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

function Counter({ value, onChange, max = 6, min = 1, label }: { value: number; onChange: (n: number) => void; max?: number; min?: number; label: string }) {
  return (
    <div className="mfield flex items-center justify-between px-2 py-1.5" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(value - 1, min))}
        className="rounded-field p-1.5 text-ink-soft transition-colors hover:bg-stone-chip disabled:opacity-40"
        disabled={value <= min}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="flex items-center gap-1.5 text-body font-bold text-ink">
        <Users className="h-3.5 w-3.5 text-ink-faint" /> {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(Math.min(value + 1, max))}
        className="rounded-field p-1.5 text-ink-soft transition-colors hover:bg-stone-chip disabled:opacity-40"
        disabled={value >= max}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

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

  const SwapButton = (
    <button
      type="button"
      onClick={swapTab}
      aria-label="Swap origin and destination"
      className="absolute -bottom-3.5 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-stone-dark bg-paper-card text-ink shadow-card transition-colors hover:bg-honey-100"
    >
      <ArrowLeftRight className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="mcard p-4 shadow-pop sm:p-5">
      {/* Mode stones — reference chips */}
      <div role="tablist" aria-label="Travel mode" className="mb-4 grid grid-cols-4 gap-1.5 rounded-field bg-stone-chip p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => setMode(t.id)}
            className={clsx(
              "flex items-center justify-center gap-1.5 rounded-field px-2 py-2.5 text-small font-bold transition-all",
              mode === t.id ? "bg-paper-card text-ink shadow-card" : "text-ink-soft hover:text-ink",
            )}
          >
            <t.icon className={clsx("h-4 w-4", mode === t.id && "text-honey-500")} /> {t.label}
          </button>
        ))}
      </div>

      {/* BUS */}
      {mode === "bus" && (
        <form onSubmit={bus.handleSubmit(goBus)} className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-[1fr_1fr_1fr_0.75fr_auto] lg:items-end" noValidate>
          <div className="relative">
            <CityInput label="From" listId="dl-bus-from" options={geo.cities} placeholder="City" error={bus.formState.errors.from?.message} {...bus.register("from")} />
            {SwapButton}
          </div>
          <CityInput label="To" listId="dl-bus-to" options={geo.cities} placeholder="City" error={bus.formState.errors.to?.message} {...bus.register("to")} />
          <CityInput label="Journey date" type="date" min={dateMin} error={bus.formState.errors.date?.message} {...bus.register("date")} />
          <div>
            <label className="mfield-label">Passengers</label>
            <Counter label="passengers" value={bus.watch("passengers")} onChange={(n) => bus.setValue("passengers", n)} />
          </div>
          <Button type="submit" size="lg" className="col-span-2 w-full lg:col-span-1 lg:w-auto">
            <Search className="h-4 w-4" /> Search
          </Button>
        </form>
      )}

      {/* TRAIN */}
      {mode === "train" && (
        <form onSubmit={train.handleSubmit(goTrain)} className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-[1fr_1fr_1fr_0.8fr_0.75fr_auto] lg:items-end" noValidate>
          <div className="relative">
            <CityInput label="From station" listId="dl-tr-from" options={geo.cities} placeholder="City / station" error={train.formState.errors.from?.message} {...train.register("from")} />
            {SwapButton}
          </div>
          <CityInput label="To station" listId="dl-tr-to" options={geo.cities} placeholder="City / station" error={train.formState.errors.to?.message} {...train.register("to")} />
          <CityInput label="Journey date" type="date" min={dateMin} error={train.formState.errors.date?.message} {...train.register("date")} />
          <Select label="Class" error={train.formState.errors.classCode?.message} {...train.register("classCode")}>
            <option value="ALL">All classes</option>
            <option value="SL">Sleeper (SL)</option>
            <option value="3A">AC 3 Tier (3A)</option>
            <option value="2A">AC 2 Tier (2A)</option>
            <option value="1A">First AC (1A)</option>
            <option value="CC">Chair Car (CC)</option>
            <option value="2S">Second Sitting (2S)</option>
            <option value="EC">Executive (EC)</option>
          </Select>
          <div>
            <label className="mfield-label">Passengers</label>
            <Counter label="passengers" value={train.watch("passengers")} onChange={(n) => train.setValue("passengers", n)} />
          </div>
          <Button type="submit" size="lg" className="col-span-2 w-full lg:col-span-1 lg:w-auto">
            <Search className="h-4 w-4" /> Search
          </Button>
        </form>
      )}

      {/* FLIGHT */}
      {mode === "flight" && (
        <form onSubmit={flight.handleSubmit(goFlight)} className="space-y-4" noValidate>
          <div className="flex rounded-field bg-stone-chip p-1 text-small font-bold sm:max-w-xs">
            {(["oneway", "roundtrip"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => flight.setValue("trip", t)}
                aria-pressed={flight.watch("trip") === t}
                className={clsx("flex-1 rounded-field px-3 py-2 transition-all", flight.watch("trip") === t ? "bg-paper-card text-ink shadow-card" : "text-ink-soft")}
              >
                {t === "oneway" ? "One-way" : "Round-trip"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-[1fr_1fr_1fr_1fr_0.8fr_0.8fr_auto] lg:items-end">
            <div className="relative">
              <CityInput label="From" listId="dl-fl-from" options={geo.airportLabels} placeholder="City (code)" error={flight.formState.errors.from?.message} {...flight.register("from")} />
              {SwapButton}
            </div>
            <CityInput label="To" listId="dl-fl-to" options={geo.airportLabels} placeholder="City (code)" error={flight.formState.errors.to?.message} {...flight.register("to")} />
            <CityInput label="Departure" type="date" min={dateMin} error={flight.formState.errors.departDate?.message} {...flight.register("departDate")} />
            <input type="date" aria-label="Return date" className="mfield" min={flight.watch("departDate")} disabled={flight.watch("trip") !== "roundtrip"} {...flight.register("returnDate")} />
            <Select label="Travellers" {...flight.register("passengers", { valueAsNumber: true })}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} traveller{n > 1 ? "s" : ""}
                </option>
              ))}
            </Select>
            <Select label="Cabin" {...flight.register("cabin")}>
              <option value="ECONOMY">Economy</option>
              <option value="PREMIUM_ECONOMY">Premium economy</option>
              <option value="BUSINESS">Business</option>
            </Select>
            <Button type="submit" size="lg" className="col-span-2 w-full lg:col-span-1 lg:w-auto">
              <Search className="h-4 w-4" /> Search
            </Button>
          </div>
        </form>
      )}

      {/* RIDE */}
      {mode === "ride" && (
        <form onSubmit={ride.handleSubmit(goRide)} className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-[1fr_1fr_1fr_0.75fr_auto] lg:items-end" noValidate>
          <div className="relative">
            <CityInput label="From" listId="dl-ride-from" options={geo.cities} placeholder="Location" error={ride.formState.errors.from?.message} {...ride.register("from")} />
            {SwapButton}
          </div>
          <CityInput label="To" listId="dl-ride-to" options={geo.cities} placeholder="Location" error={ride.formState.errors.to?.message} {...ride.register("to")} />
          <CityInput label="Departure date" type="date" min={dateMin} error={ride.formState.errors.date?.message} {...ride.register("date")} />
          <div>
            <label className="mfield-label">Seats needed</label>
            <Counter label="seats" value={ride.watch("seats")} onChange={(n) => ride.setValue("seats", n)} />
          </div>
          <Button type="submit" size="lg" variant="dark" className="col-span-2 w-full lg:col-span-1 lg:w-auto">
            <Search className="h-4 w-4" /> Search
          </Button>
        </form>
      )}

      <p className="mt-3.5 flex items-center gap-2 text-tiny text-ink-faint">
        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
        Train availability is indicative until charting · Car rides are 100% commission-free for drivers
      </p>
    </div>
  );
}
