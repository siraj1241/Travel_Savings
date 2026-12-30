import { ensureSeeded } from "@/server/db/seed";
import { getStore } from "@/server/db/store";
import { materializeAll, type OpenDataPayload } from "./materialize";
import { readCache, writeCache } from "./supabase";

/**
 * Inventory service — keeps the store's bus/train/flight inventory in
 * sync with OPEN DATA (no hardcoded inventory).
 *
 * Strategy (fast UX first, freshness second):
 *  1. First call on an instance materializes instantly from the committed
 *     snapshots (real datasets fetched from open sources — see
 *     scripts/build-snapshots.mjs for provenance).
 *  2. A background refresh then runs once per instance: it prefers the
 *     Supabase shared cache (fresh ≤12h), otherwise re-fetches the open
 *     datasets live and writes the result back to Supabase so every
 *     serverless instance shares one inventory.
 *
 * Everything degrades gracefully: if Supabase/GitHub are unreachable the
 * snapshots remain the source of truth. User-facing searches ALWAYS serve
 * this fetched data; only the admin console keeps seeded sample bookings.
 */

const LIVE = {
  trains: "https://raw.githubusercontent.com/datameet/railways/master/trains.json",
  airports: "https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat",
  routes: "https://raw.githubusercontent.com/jpatokal/openflights/master/data/routes.dat",
};

const AIRLINE_NAMES: Record<string, string> = {
  "6E": "IndiGo", AI: "Air India", UK: "Vistara", SG: "SpiceJet",
  QP: "Akasa Air", IX: "Air India Express", "9I": "Alliance Air", G8: "Go First",
};

const MAJOR_STATION_CITY: Record<string, string> = {
  SBC: "Bangalore", YPR: "Bangalore", BNC: "Bangalore", MAS: "Chennai", MS: "Chennai",
  NDLS: "Delhi", DLI: "Delhi", NZM: "Delhi", DEE: "Delhi", ANVT: "Delhi",
  CSTM: "Mumbai", LTT: "Mumbai", BCT: "Mumbai", BDTS: "Mumbai", BVI: "Mumbai",
  SC: "Hyderabad", HYB: "Hyderabad", LPI: "Hyderabad", PUNE: "Pune", PNVL: "Pune",
  JP: "Jaipur", AII: "Jaipur", ADI: "Ahmedabad", MYS: "Mysore", ERS: "Kochi",
  TVC: "Trivandrum", CBE: "Coimbatore", MAQ: "Mangalore", MAJN: "Mangalore",
  MAO: "Goa", HWH: "Kolkata", SDAH: "Kolkata", KOAA: "Kolkata", LKO: "Lucknow",
  LJN: "Lucknow", BSB: "Varanasi", CNB: "Kanpur", ALD: "Prayagraj", NGP: "Nagpur",
  BPL: "Bhopal", INDB: "Indore", JBP: "Jabalpur", ASR: "Amritsar", JAT: "Jammu",
  JU: "Jodhpur", UDZ: "Udaipur", PNBE: "Patna", GAYA: "Gaya", DHN: "Dhanbad",
  RNC: "Ranchi", BBS: "Bhubaneswar", PURI: "Puri", VSKP: "Visakhapatnam",
  BZA: "Vijayawada", TPTY: "Tirupati", TPJ: "Trichy", MDU: "Madurai", NCJ: "Nagercoil",
  UBL: "Hubli", SUR: "Solapur", KOP: "Kolhapur", PDY: "Pondicherry", KLK: "Kalka",
  DDN: "Dehradun", CDG: "Chandigarh", GKP: "Gorakhpur", BSB1: "Varanasi", DBG: "Darbhanga",
  ASN: "Asansol", GWL: "Gwalior", AGC: "Agra", JHS: "Jhansi", BSP: "Bilaspur",
  RJY: "Rajahmundry", AWB: "Aurangabad", NK: "Nashik", KOTA: "Kota", RTM: "Ratlam",
};

let refreshing: Promise<void> | null = null;

/** Snapshots committed to the repo (provenance in file headers). */
import trainsSnapshot from "./snapshots/indian-trains.json";
import airportsSnapshot from "./snapshots/airports-india.json";
import routesSnapshot from "./snapshots/routes-india.json";

function snapshotPayload(): OpenDataPayload {
  const snap = trainsSnapshot as unknown as { trains: OpenDataPayload["trains"] };
  const air = airportsSnapshot as unknown as { airports: OpenDataPayload["airports"] };
  const rts = routesSnapshot as unknown as { routes: OpenDataPayload["routes"]; airlines: Record<string, string> };
  return { trains: snap.trains, airports: air.airports, routes: rts.routes, airlines: rts.airlines };
}

function applyToStore(payload: OpenDataPayload, source: string): void {
  const store = getStore();
  const result = materializeAll(payload);
  store.busSchedules = result.buses;
  store.trainSchedules = result.trains;
  store.flightSchedules = result.flights;
  store.geoCities = result.cities;
  store.geoStations = result.geo.stations;
  store.geoAirports = result.geo.airports;
  store.inventorySource = source;
  store.inventorySyncedAt = new Date().toISOString();
}

/** Ensure inventory exists for this instance. Sync + safe to call anywhere. */
export function ensureInventory(): void {
  const store = getStore();
  if (store.inventorySyncedAt) return;
  ensureSeeded();
  applyToStore(snapshotPayload(), `snapshot (${(trainsSnapshot as { retrievedAt?: string }).retrievedAt ?? "open-data"})`);
  if (!refreshing) {
    refreshing = backgroundRefresh().finally(() => {
      // Allow a re-refresh after 12h idle on a long-lived instance.
      setTimeout(() => (refreshing = null), 12 * 60 * 60 * 1000);
    });
    refreshing.catch(() => undefined); // never surface background errors to callers
  }
}

/** Fetch a URL with a hard timeout, or null. */
async function fetchText(url: string, timeoutMs: number): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/** Filter the raw datameet trains dataset to major intercity routes. */
function filterTrains(raw: string): OpenDataPayload["trains"] {
  const parsed = JSON.parse(raw) as { features: { properties: Record<string, unknown> }[] };
  const BOOKABLE = new Set(["SF", "Exp", "Mail", "JShtb", "GR", "Raj", "Shtb", "SKr", "Drnt", "Klkt", "Hyd"]);
  const out: OpenDataPayload["trains"] = [];
  const seen = new Set<string>();
  for (const f of parsed.features) {
    const p = f.properties;
    const fromCity = MAJOR_STATION_CITY[p.from_station_code as string];
    const toCity = MAJOR_STATION_CITY[p.to_station_code as string];
    if (!fromCity || !toCity || fromCity === toCity) continue;
    if (!BOOKABLE.has(p.type as string)) continue;
    const number = p.number as string;
    if (seen.has(number)) continue;
    const dep = String(p.departure ?? "").slice(0, 5);
    const arr = String(p.arrival ?? "").slice(0, 5);
    if (!/^\d{2}:\d{2}$/.test(dep) || !/^\d{2}:\d{2}$/.test(arr)) continue;
    const classes: string[] = [];
    if (p.sleeper) classes.push("SL");
    if (p.third_ac) classes.push("3A");
    if (p.second_ac) classes.push("2A");
    if (p.first_ac) classes.push("1A");
    if (p.chair_car) classes.push("CC");
    if (p.first_class) classes.push("FC");
    if (classes.length === 0) continue;
    seen.add(number);
    out.push({
      number,
      name: String(p.name),
      from: { code: p.from_station_code as string, city: fromCity, name: String(p.from_station_name) },
      to: { code: p.to_station_code as string, city: toCity, name: String(p.to_station_name) },
      departure: dep,
      arrival: arr,
      durationMinutes: ((p.duration_h as number) ?? 0) * 60 + ((p.duration_m as number) ?? 0),
      distanceKm: (p.distance as number) ?? 0,
      classes,
      type: String(p.type),
    });
  }
  return out;
}

/** Filter OpenFlights CSVs to India + domestic routes of real carriers. */
function filterAirports(raw: string): OpenDataPayload["airports"] {
  const RENAME: Record<string, string> = { Madras: "Chennai", Bombay: "Mumbai", Calcutta: "Kolkata", Bangaluru: "Bangalore", Banglore: "Bangalore" };
  const out: OpenDataPayload["airports"] = [];
  const byIata = new Set<string>();
  for (const line of raw.split("\n")) {
    const m = line.match(/^(\d+),"?(.*?)"?,"(.*?)","India","([A-Z]{3})","(.*?)",(-?[\d.]+),(-?[\d.]+),/);
    if (!m) continue;
    const iata = m[4];
    if (iata === "\\N" || byIata.has(iata)) continue;
    byIata.add(iata);
    out.push({ iata, name: m[2].replace(/"/g, ""), city: RENAME[m[3]] ?? m[3], lat: Number(m[6]), lon: Number(m[7]) });
  }
  return out;
}

function filterRoutes(raw: string, iatas: Set<string>): OpenDataPayload["routes"] {
  const out: OpenDataPayload["routes"] = [];
  const seen = new Set<string>();
  for (const line of raw.split("\n")) {
    const p = line.split(",");
    const airline = p[0];
    const from = p[2];
    const to = p[4];
    if (!AIRLINE_NAMES[airline] || !iatas.has(from) || !iatas.has(to)) continue;
    const key = `${airline}-${from}-${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ airline, from, to });
  }
  return out;
}

async function backgroundRefresh(): Promise<void> {
  // 1) Shared Supabase cache (fresh) → refresh from it (fast, one small row).
  const cached = await readCache<OpenDataPayload>();
  if (cached) {
    applyToStore(cached.data, `supabase-cache (${cached.syncedAt.slice(0, 10)})`);
    return;
  }
  // 2) Live open datasets (heavier — runs at most once per 12h globally
  //    thanks to the cache write below).
  const [trainsRaw, airportsRaw, routesRaw] = await Promise.all([
    fetchText(LIVE.trains, 45_000),
    fetchText(LIVE.airports, 20_000),
    fetchText(LIVE.routes, 20_000),
  ]);
  if (trainsRaw && airportsRaw && routesRaw) {
    const airports = filterAirports(airportsRaw) ?? [];
    const payload: OpenDataPayload = {
      trains: filterTrains(trainsRaw),
      airports,
      routes: filterRoutes(routesRaw, new Set(airports.map((a) => a.iata))),
      airlines: AIRLINE_NAMES,
    };
    if ((payload.trains?.length ?? 0) > 100 && (payload.routes?.length ?? 0) > 50) {
      applyToStore(payload, "live-open-data");
      await writeCache(payload, "live-open-data");
      return;
    }
  }
  // 3) Snapshots already applied — nothing further to do.
}
