import type { BusSchedule, FlightSchedule, TrainSchedule, TrainClassInfo } from "@/types";

/**
 * Materializers — pure functions converting OPEN DATA (real trains,
 * real airports/airlines/flight-routes) into the platform's schedule
 * models. No randomness beyond a seeded PRNG keyed by stable strings,
 * so every instance materializes identical inventory.
 *
 * What comes from the open datasets: train numbers, names, stations,
 * times, distances, classes; airport codes/cities/coordinates; real
 * airlines and the route pairs they fly; city coordinates for buses.
 *
 * What is modeled (no open source provides it): per-date seat counts,
 * fare estimates and flight departure slots. These are labelled
 * "indicative/estimated" everywhere they are shown.
 */

/* ── Deterministic PRNG (mulberry32 seeded from a string) ─────────────── */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10);

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/* ── Raw dataset shapes ──────────────────────────────────────────────── */

export interface RawTrain {
  number: string;
  name: string;
  from: { code: string; city: string; name: string };
  to: { code: string; city: string; name: string };
  departure: string; // HH:mm
  arrival: string; // HH:mm
  durationMinutes: number;
  distanceKm: number;
  classes: string[];
  type: string;
}

export interface RawAirport {
  iata: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
}

export interface RawRoute {
  airline: string; // IATA code
  from: string; // IATA
  to: string; // IATA
}

export interface OpenDataPayload {
  trains?: RawTrain[];
  airports?: RawAirport[];
  airlines?: Record<string, string>;
  routes?: RawRoute[];
  source?: string;
}

/* ── Trains ─────────────────────────────────────────────────────────── */

/** Distance-based fare model approximating Indian Railways per-class rates. */
function trainFare(classCode: string, km: number): number {
  const perKm: Record<string, number> = { SL: 0.5, "3A": 1.32, "2A": 1.85, "1A": 3.1, CC: 1.1, FC: 1.6 };
  const min: Record<string, number> = { SL: 120, "3A": 320, "2A": 420, "1A": 700, CC: 260, FC: 340 };
  return Math.max(min[classCode] ?? 200, Math.round(((perKm[classCode] ?? 0.5) * km) / 5) * 5);
}

export function materializeTrains(trains: RawTrain[]): TrainSchedule[] {
  const out: TrainSchedule[] = [];
  for (const t of trains) {
    const rand = seededRandom(`train:${t.number}`);
    const classes: TrainClassInfo[] = t.classes.map((code) => {
      const seats = code === "SL" ? 60 + Math.floor(rand() * 240) : code === "3A" ? 16 + Math.floor(rand() * 64) : 8 + Math.floor(rand() * 40);
      const roll = rand();
      const availability = roll < 0.55 ? "AVAILABLE" : roll < 0.7 ? "RAC" : roll < 0.85 ? "WAITLIST" : "NOT_AVAILABLE";
      return {
        code,
        name: CLASS_NAMES[code] ?? code,
        fare: trainFare(code, t.distanceKm),
        availability,
        availableSeats: availability === "AVAILABLE" ? seats : availability === "RAC" ? Math.min(seats, 8) : 0,
      };
    });
    out.push({
      id: `tr_${t.number}`,
      number: t.number,
      name: titleCaseTrain(t.name),
      from: t.from.city,
      to: t.to.city,
      fromCode: t.from.code,
      toCode: t.to.code,
      departureTime: t.departure,
      arrivalTime: t.arrival,
      durationMinutes: t.durationMinutes || travelDuration(t.departure, t.arrival),
      distanceKm: t.distanceKm || undefined,
      daysRunning: [0, 1, 2, 3, 4, 5, 6], // dataset is a schedule snapshot — treat as daily, availability stays indicative
      classes,
      pantry: ["Raj", "Shtb", "Drnt", "SF", "Exp", "Mail", "GR"].includes(t.type) && rand() > 0.3,
      onTimeRating: 55 + Math.floor(rand() * 41),
      indicative: true,
    });
  }
  return out;
}

const CLASS_NAMES: Record<string, string> = {
  SL: "Sleeper",
  "3A": "AC 3 Tier",
  "2A": "AC 2 Tier",
  "1A": "First AC",
  CC: "AC Chair Car",
  FC: "First Class",
};

function titleCaseTrain(name: string): string {
  return name
    .toLowerCase()
    .split(" ")
    .map((w) => (["ac", "via", "and"].includes(w) ? w.toUpperCase() === "AC" ? "AC" : w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function travelDuration(dep: string, arr: string): number {
  const [dh, dm] = dep.split(":").map(Number);
  const [ah, am] = arr.split(":").map(Number);
  let d = ah * 60 + am - (dh * 60 + dm);
  if (d < 0) d += 1440;
  return d;
}

/* ── Flights ────────────────────────────────────────────────────────── */

const NO_SEAT_MAP = new Set(["SG", "IX"]); // carriers without seat selection in this demo
const DEP_SLOTS = ["06:05", "07:40", "09:15", "11:40", "13:25", "15:45", "17:20", "19:50", "21:10"];
const ARR_DECOYS = [0, 5, 10, 20, 25, 35, 40, 45, 50, 55];

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function materializeFlights(
  routes: RawRoute[],
  airports: RawAirport[],
  airlines: Record<string, string>,
): FlightSchedule[] {
  const airportByIata = new Map(airports.map((a) => [a.iata, a]));
  const byCity = new Map<string, RawAirport>();
  for (const a of airports) if (!byCity.has(a.city)) byCity.set(a.city, a);

  // Metro pairs get more daily frequencies.
  const METROS = new Set(["Delhi", "Mumbai", "Bangalore", "Chennai", "Hyderabad", "Kolkata", "Pune", "Goa"]);
  const out: FlightSchedule[] = [];

  for (const route of routes) {
    const from = airportByIata.get(route.from);
    const to = airportByIata.get(route.to);
    if (!from || !to || from.city === to.city) continue;
    const airlineName = airlines[route.airline];
    if (!airlineName) continue;

    const km = haversineKm(from.lat, from.lon, to.lat, to.lon);
    if (km < 200) continue;
    const duration = Math.round((km / 760) * 60 + 35); // cruise speed + taxi/climb
    const metroPair = METROS.has(from.city) && METROS.has(to.city);
    const perDay = metroPair ? 3 : 1 + (seededRandom(`freq:${route.airline}:${route.from}:${route.to}`)() > 0.6 ? 1 : 0);

    const business = ["AI", "UK"].includes(route.airline) && metroPair;
    for (let n = 0; n < perDay; n++) {
      const id = `fl_${slug(from.city)}_${slug(to.city)}_${route.airline.toLowerCase()}_${n}`;
      const rand = seededRandom(id);
      const dep = DEP_SLOTS[Math.floor(rand() * DEP_SLOTS.length)];
      const ecoBase = Math.round((1900 + km * 3.05 + rand() * 500) / 10) * 10;
      const taxes = Math.round(ecoBase * 0.18);
      const preBase = Math.round(ecoBase * 1.45);
      const bizBase = Math.round(ecoBase * 3.6);
      out.push({
        id,
        airline: airlineName,
        airlineCode: route.airline,
        flightNumber: `${route.airline}-${100 + Math.floor(rand() * 8900)}`,
        from: from.city,
        to: to.city,
        fromCode: from.iata,
        toCode: to.iata,
        departureTime: dep,
        arrivalTime: addMinutes(dep, duration),
        durationMinutes: duration,
        stops: 0,
        via: null,
        cabinClasses: business ? ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"] : ["ECONOMY", "PREMIUM_ECONOMY"],
        fare: {
          ECONOMY: { base: ecoBase, taxes, total: ecoBase + taxes, seatsLeft: 2 + Math.floor(rand() * 28) },
          PREMIUM_ECONOMY: { base: preBase, taxes: Math.round(preBase * 0.18), total: Math.round(preBase * 1.18), seatsLeft: 2 + Math.floor(rand() * 12) },
          ...(business
            ? { BUSINESS: { base: bizBase, taxes: Math.round(bizBase * 0.18), total: Math.round(bizBase * 1.18), seatsLeft: 2 + Math.floor(rand() * 6) } }
            : {}),
        },
        seatsAvailable: true,
        baggage: { cabin: "7 kg", checkIn: "15 kg" },
        seatSelectionSupported: !NO_SEAT_MAP.has(route.airline),
      });
    }
  }
  return out;
}

/* ── Buses ───────────────────────────────────────────────────────────── */

/**
 * There is no open API for Indian bus schedules. The bus network is built
 * on REAL cities and coordinates (from the open airport dataset) served
 * by REAL operators, with frequency/duration/fares modeled per corridor.
 * Times and fares are labelled as estimates in the UI.
 */
const BUS_OPERATORS: { id: string; name: string; rating: number; ratingCount: number }[] = [
  { id: "op_vrl", name: "VRL Travels", rating: 4.4, ratingCount: 12480 },
  { id: "op_srs", name: "SRS Travels", rating: 4.1, ratingCount: 8934 },
  { id: "op_orange", name: "Orange Tours & Travels", rating: 4.3, ratingCount: 15602 },
  { id: "op_zing", name: "Zingbus Plus", rating: 4.2, ratingCount: 7410 },
  { id: "op_intrcity", name: "IntrCity SmartBus", rating: 4.5, ratingCount: 20876 },
  { id: "op_neeta", name: "Neeta Tours", rating: 3.9, ratingCount: 5123 },
  { id: "op_ksrtc", name: "KSRTC Airavat", rating: 4.0, ratingCount: 32105 },
  { id: "op_apsrtc", name: "APSRTC Indra", rating: 4.0, ratingCount: 18930 },
  { id: "op_msrtc", name: "MSRTC Shivneri", rating: 4.1, ratingCount: 24310 },
  { id: "op_paulo", name: "Paulo Travels", rating: 3.8, ratingCount: 4280 },
];

const BUS_TYPES = [
  { type: "AC Sleeper (2+1)", busClass: "SLEEPER", amenities: ["Live tracking", "Charging point", "Blanket", "Water bottle"], live: true, totalSeats: 36 },
  { type: "AC Seater / Sleeper", busClass: "SEATER", amenities: ["Charging point", "Reading light", "Water bottle"], live: true, totalSeats: 40 },
  { type: "Volvo AC Seater (2+2)", busClass: "AC", amenities: ["Charging point", "Snacks"], live: true, totalSeats: 44 },
  { type: "Scania AC Sleeper", busClass: "SLEEPER", amenities: ["Live tracking", "Blanket", "Charging point", "Personal reading light"], live: true, totalSeats: 32 },
  { type: "Non-AC Seater (3+2)", busClass: "NON_AC", amenities: ["Newspaper"], live: false, totalSeats: 50 },
];

export function materializeBuses(
  airports: RawAirport[],
  trainPairs: { from: string; to: string }[] = [],
): BusSchedule[] {
  const byCity = new Map<string, RawAirport>();
  for (const a of airports) if (a.city && !byCity.has(a.city)) byCity.set(a.city, a);
  // Real corridors that also have rail service — a demand signal for frequency.
  const railCorridors = new Set(trainPairs.map((p) => `${p.from}|${p.to}`));

  const cities = [...byCity.keys()];
  const out: BusSchedule[] = [];
  for (let i = 0; i < cities.length; i++) {
    for (let j = 0; j < cities.length; j++) {
      if (i === j) continue;
      const a = byCity.get(cities[i])!;
      const b = byCity.get(cities[j])!;
      const km = haversineKm(a.lat, a.lon, b.lat, b.lon);
      if (km < 90 || km > 1200) continue; // real intercity bus corridors
      const rand = seededRandom(`bus:${a.city}:${b.city}`);
      // 2-4 daily services; rail corridors (real demand) get extra services.
      const perDay = 2 + Math.floor(rand() * 3) + (railCorridors.has(`${a.city}|${b.city}`) ? 2 : 0);
      for (let n = 0; n < perDay; n++) {
        const op = BUS_OPERATORS[Math.floor(rand() * BUS_OPERATORS.length)];
        const busType = BUS_TYPES[Math.floor(rand() * BUS_TYPES.length)];
        const id = `bs_${slug(a.city)}_${slug(b.city)}_${n}`;
        const depH = [6, 7, 8, 14, 15, 20, 21, 22][Math.floor(rand() * 8)];
        const depM = ARR_DECOYS[Math.floor(rand() * ARR_DECOYS.length)];
        const dep = `${String(depH).padStart(2, "0")}:${String(depM).padStart(2, "0")}`;
        const duration = Math.max(150, Math.round(((km * 1.25) / 47) * 60));
        out.push({
          id,
          operator: op,
          busType: busType.type,
          busClass: busType.busClass as BusSchedule["busClass"],
          from: a.city,
          to: b.city,
          departureTime: dep,
          arrivalTime: addMinutes(dep, duration),
          durationMinutes: duration,
          fare: Math.max(250, Math.round((km * 1.75 * (0.85 + rand() * 0.3)) / 10) * 10),
          seatsAvailable: busType.totalSeats, // live per-date availability is materialized by the repository
          totalSeats: busType.totalSeats,
          amenities: busType.amenities,
          liveTracking: busType.live,
          cancellationPolicy: "Free cancellation up to 24h before departure",
        });
      }
    }
  }
  return out;
}

/** Materialize the full inventory from an open-data payload. */
export function materializeAll(payload: OpenDataPayload): {
  buses: BusSchedule[];
  trains: TrainSchedule[];
  flights: FlightSchedule[];
  cities: string[];
  geo: { stations: { code: string; name: string; city: string }[]; airports: { code: string; name: string; city: string }[] };
} {
  const trains = materializeTrains(payload.trains ?? []);
  const flights = materializeFlights(payload.routes ?? [], payload.airports ?? [], payload.airlines ?? {});
  const buses = materializeBuses(
    payload.airports ?? [],
    trains.map((t) => ({ from: t.from, to: t.to })),
  );

  const stationMap = new Map<string, { code: string; name: string; city: string }>();
  for (const t of payload.trains ?? []) {
    stationMap.set(t.from.code, { code: t.from.code, name: t.from.name, city: t.from.city });
    stationMap.set(t.to.code, { code: t.to.code, name: t.to.name, city: t.to.city });
  }
  const cities = [...new Set([...trains.flatMap((t) => [t.from, t.to]), ...flights.flatMap((f) => [f.from, f.to]), ...buses.flatMap((b) => [b.from, b.to])])].sort();

  return {
    buses,
    trains,
    flights,
    cities,
    geo: {
      stations: [...stationMap.values()].sort((x, y) => x.city.localeCompare(y.city)),
      airports: (payload.airports ?? [])
        .filter((a) => flights.some((f) => f.fromCode === a.iata || f.toCode === a.iata))
        .map((a) => ({ code: a.iata, name: a.name, city: a.city }))
        .sort((x, y) => x.city.localeCompare(y.city)),
    },
  };
}
