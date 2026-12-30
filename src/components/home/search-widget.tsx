"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bus, TrainFront, Plane, Car, ArrowLeftRight, Search, Users, CalendarDays, Minus, Plus } from "lucide-react";
import { clsx } from "clsx";
import { CITIES, STATIONS, AIRPORTS } from "@/constants/geo";
import { todayISO, dateAhead } from "@/lib/format";
import { CityInput, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * The hero search widget — four travel modes, each with its own schema
 * and deep-link query params into the search pages.
 */

type Mode = "bus" | "train" | "flight" | "ride";

const TABS: { id: Mode; label: string; icon: typeof Bus }[] = [
  { id: "bus", label: "Bus", icon: Bus },
  { id: "train", label: "Train", icon: TrainFront },
  { id: "flight", label: "Flight", icon: Plane },
  { id: "ride", label: "Car rides", icon: Car },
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

const DATALISTS = {
  cities: CITIES.map((c) => c.name),
  stations: STATIONS.map((s) => `${s.city} (${s.code})`),
  airports: AIRPORTS.map((a) => `${a.city} (${a.code})`),
};

function Counter({ value, onChange, max = 6, min = 1 }: { value: number; onChange: (n: number) => void; max?: number; min?: number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-300 bg-white px-2.5 py-2">
      <button type="button" aria-label="Decrease" onClick={() => onChange(Math.max(value - 1, min))} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40" disabled={value <= min}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
        <Users className="h-3.5 w-3.5 text-slate-400" /> {value}
      </span>
      <button type="button" aria-label="Increase" onClick={() => onChange(Math.min(value + 1, max))} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40" disabled={value >= max}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function SearchWidget({ initialMode = "bus" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const router = useRouter();

  const bus = useForm<z.infer<typeof busSchema>>({ resolver: zodResolver(busSchema), defaultValues: { from: "Bangalore", to: "Chennai", date: dateAhead(1), passengers: 1 } });
  const train = useForm<z.infer<typeof trainSchema>>({ resolver: zodResolver(trainSchema), defaultValues: { from: "Bangalore", to: "Chennai", date: dateAhead(1), classCode: "ALL", passengers: 1 } });
  const flight = useForm<z.infer<typeof flightSchema>>({ resolver: zodResolver(flightSchema), defaultValues: { from: "Bangalore", to: "Delhi", departDate: dateAhead(3), trip: "oneway", passengers: 1, cabin: "ECONOMY" } });
  const ride = useForm<z.infer<typeof rideSchema>>({ resolver: zodResolver(rideSchema), defaultValues: { from: "Bangalore", to: "Chennai", date: dateAhead(1), seats: 1 } });

  function swap(form: { from: string; to: string }) {
    // Swap helper shared by tabs via watch/setValue below.
    void form;
  }
  void swap;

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
  const btn = "h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <div className="w-full rounded-2xl bg-white p-4 shadow-pop sm:p-5">
      {/* Mode tabs */}
      <div role="tablist" aria-label="Travel mode" className="mb-4 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1.5 sm:grid-cols-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => setMode(t.id)}
            className={clsx(
              "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-all sm:text-sm",
              mode === t.id ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700",
            )}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* BUS */}
      {mode === "bus" && (
        <form onSubmit={bus.handleSubmit(goBus)} className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_0.7fr_auto] lg:items-end" noValidate>
          <CityInput label="From" listId="dl-bus-from" options={DATALISTS.cities} placeholder="City" error={bus.formState.errors.from?.message} {...bus.register("from")} />
          <div className="relative">
            <CityInput label="To" listId="dl-bus-to" options={DATALISTS.cities} placeholder="City" error={bus.formState.errors.to?.message} {...bus.register("to")} />
          </div>
          <CityInput label="Journey date" type="date" min={dateMin} error={bus.formState.errors.date?.message} {...bus.register("date")} />
          <div>
            <label className="label">Passengers</label>
            <Counter value={bus.watch("passengers")} onChange={(n) => bus.setValue("passengers", n)} />
          </div>
          <Button type="submit" className="col-span-2 h-11 lg:col-span-1">
            <Search className="h-4 w-4" /> Search buses
          </Button>
        </form>
      )}

      {/* TRAIN */}
      {mode === "train" && (
        <form onSubmit={train.handleSubmit(goTrain)} className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_0.8fr_0.7fr_auto] lg:items-end" noValidate>
          <CityInput label="From station" listId="dl-tr-from" options={DATALISTS.cities} placeholder="City / station" error={train.formState.errors.from?.message} {...train.register("from")} />
          <CityInput label="To station" listId="dl-tr-to" options={DATALISTS.cities} placeholder="City / station" error={train.formState.errors.to?.message} {...train.register("to")} />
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
            <label className="label">Passengers</label>
            <Counter value={train.watch("passengers")} onChange={(n) => train.setValue("passengers", n)} />
          </div>
          <Button type="submit" className="col-span-2 h-11 lg:col-span-1">
            <Search className="h-4 w-4" /> Search trains
          </Button>
        </form>
      )}

      {/* FLIGHT */}
      {mode === "flight" && (
        <form onSubmit={flight.handleSubmit(goFlight)} className="space-y-3" noValidate>
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold sm:max-w-xs">
            {(["oneway", "roundtrip"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => flight.setValue("trip", t)}
                aria-pressed={flight.watch("trip") === t}
                className={clsx("flex-1 rounded-lg px-3 py-2 transition-all", flight.watch("trip") === t ? "bg-white text-brand-700 shadow-sm" : "text-slate-500")}
              >
                {t === "oneway" ? "One-way" : "Round-trip"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_0.8fr_0.8fr_auto] lg:items-end">
            <CityInput label="From" listId="dl-fl-from" options={DATALISTS.airports} placeholder="City (code)" error={flight.formState.errors.from?.message} {...flight.register("from")} />
            <CityInput label="To" listId="dl-fl-to" options={DATALISTS.airports} placeholder="City (code)" error={flight.formState.errors.to?.message} {...flight.register("to")} />
            <CityInput label="Departure" type="date" min={dateMin} error={flight.formState.errors.departDate?.message} {...flight.register("departDate")} />
            <input
              type="date"
              aria-label="Return date"
              className={btn}
              min={flight.watch("departDate")}
              disabled={flight.watch("trip") !== "roundtrip"}
              {...flight.register("returnDate")}
            />
            <Select label="Travellers" error={undefined} {...flight.register("passengers", { valueAsNumber: true })}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n} traveller{n > 1 ? "s" : ""}</option>
              ))}
            </Select>
            <Select label="Class" {...flight.register("cabin")}>
              <option value="ECONOMY">Economy</option>
              <option value="PREMIUM_ECONOMY">Premium economy</option>
              <option value="BUSINESS">Business</option>
            </Select>
            <Button type="submit" className="col-span-2 h-11 lg:col-span-1">
              <Search className="h-4 w-4" /> Search flights
            </Button>
          </div>
        </form>
      )}

      {/* RIDE */}
      {mode === "ride" && (
        <form onSubmit={ride.handleSubmit(goRide)} className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_0.7fr_auto] lg:items-end" noValidate>
          <CityInput label="From" listId="dl-ride-from" options={DATALISTS.cities} placeholder="Location" error={ride.formState.errors.from?.message} {...ride.register("from")} />
          <CityInput label="To" listId="dl-ride-to" options={DATALISTS.cities} placeholder="Location" error={ride.formState.errors.to?.message} {...ride.register("to")} />
          <CityInput label="Departure date" type="date" min={dateMin} error={ride.formState.errors.date?.message} {...ride.register("date")} />
          <div>
            <label className="label">Seats needed</label>
            <Counter value={ride.watch("seats")} onChange={(n) => ride.setValue("seats", n)} />
          </div>
          <Button type="submit" className="col-span-2 h-11 lg:col-span-1" variant="accent">
            <Search className="h-4 w-4" /> Search rides
          </Button>
        </form>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
        <CalendarDays className="h-3.5 w-3.5" />
        <span>Train availability is indicative until charting · Carpool rides are 100% commission-free for drivers</span>
      </div>
    </div>
  );
}
