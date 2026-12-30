/**
 * Snapshot builder — filters open datasets into committed runtime caches.
 *
 * Sources (all open data):
 *  - datameet/railways        → Indian trains (NTES-derived), trains.json
 *  - jpatokal/openflights     → airports.dat, routes.dat
 *
 * Run: node scripts/build-snapshots.mjs
 * Inputs:  /tmp/opendata/{trains.json,airports.dat,routes.dat}
 * Outputs: src/server/integrations/open-data/snapshots/*.json
 */
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "src/server/integrations/open-data/snapshots");
fs.mkdirSync(OUT, { recursive: true });

const retrievedAt = new Date().toISOString().slice(0, 10);
const write = (name, data) => {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, data.trains || data.routes ? 0 : 2));
  console.log("wrote", name, (fs.statSync(path.join(OUT, name)).size / 1024).toFixed(1) + "KB");
};

/* ── Major stations: real IR codes → city names (factual mapping) ── */
const MAJOR = {
  SBC: "Bangalore", YPR: "Bangalore", BNC: "Bangalore",
  MAS: "Chennai", MS: "Chennai",
  NDLS: "Delhi", DLI: "Delhi", NZM: "Delhi", DEE: "Delhi", ANVT: "Delhi",
  CSTM: "Mumbai", LTT: "Mumbai", BCT: "Mumbai", BDTS: "Mumbai", BVI: "Mumbai",
  SC: "Hyderabad", HYB: "Hyderabad", LPI: "Hyderabad",
  PUNE: "Pune", JP: "Jaipur", AII: "Jaipur",
  ADI: "Ahmedabad", BRC: "Vadodara", ST: "Surat",
  MYS: "Mysore", ERS: "Kochi", TVC: "Trivandrum", CBE: "Coimbatore",
  MAQ: "Mangalore", MAO: "Goa", MAJN: "Mangalore",
  HWH: "Kolkata", SDAH: "Kolkata", KOAA: "Kolkata",
  LKO: "Lucknow", LJN: "Lucknow", BSB: "Varanasi", CNB: "Kanpur",
  ALD: "Prayagraj", NGP: "Nagpur", BPL: "Bhopal", INDB: "Indore", JBP: "Jabalpur",
  ASR: "Amritsar", JAT: "Jammu", JU: "Jodhpur", UDZ: "Udaipur", ABR: "Ahmedabad",
  PNBE: "Patna", GAYA: "Gaya", DHN: "Dhanbad", RNC: "Ranchi",
  BBS: "Bhubaneswar", PURI: "Puri", VSKP: "Visakhapatnam", BZA: "Vijayawada",
  TPTY: "Tirupati", TPJ: "Trichy", MDU: "Madurai", NCJ: "Nagercoil",
  UBL: "Hubli", SUR: "Solapur", KOP: "Kolhapur", PDY: "Pondicherry",
  RJY: "Rajahmundry", GNT: "Guntur", NED: "Nanded", AWB: "Aurangabad",
  KLK: "Kalka", DDN: "Dehradun", CDG: "Chandigarh", JUC: "Jalandhar",
  GKP: "Gorakhpur", BUI: "Ghazipur", CPR: "Chhapra", MFP: "Muzaffarpur",
  DBG: "Darbhanga", BGP: "Bhagalpur", JSME: "Jasidih", ASN: "Asansol",
  BZA: "Vijayawada", MYS: "Mysore", KOTA: "Kota", RTM: "Ratlam",
  GWL: "Gwalior", AGC: "Agra", JHS: "Jhansi", ET: "Itarsi",
  BSP: "Bilaspur", R: "Raipur", DURG: "Durgapur", TATA: "Jamshedpur",
  PNVL: "Pune", NK: "Nashik", MMR: "Manmad", DD: "Daund",
};

/* ─────────────────────────── Trains ─────────────────────────── */
const raw = JSON.parse(fs.readFileSync("/tmp/opendata/trains.json", "utf8"));
const BOOKABLE_TYPES = new Set(["SF", "Exp", "Mail", "JShtb", "GR", "Raj", "Shtb", "SKr", "Drnt", "Klkt", "Hyd", "Garib", "Duronto", "Superfast", "AC"]);

const classesOf = (t) => {
  const c = [];
  if (t.sleeper) c.push("SL");
  if (t.third_ac) c.push("3A");
  if (t.second_ac) c.push("2A");
  if (t.first_ac) c.push("1A");
  if (t.chair_car) c.push("CC");
  if (t.first_class) c.push("FC");
  return c;
};

const seen = new Set();
const trains = [];
for (const f of raw.features) {
  const t = f.properties;
  if (!BOOKABLE_TYPES.has(t.type)) continue;
  const fromCity = MAJOR[t.from_station_code];
  const toCity = MAJOR[t.to_station_code];
  if (!fromCity || !toCity || fromCity === toCity) continue;
  const key = t.number;
  if (seen.has(key)) continue;
  seen.add(key);
  const dep = (t.departure || "").slice(0, 5);
  const arr = (t.arrival || "").slice(0, 5);
  if (!/^\d{2}:\d{2}$/.test(dep) || !/^\d{2}:\d{2}$/.test(arr)) continue;
  const classes = classesOf(t);
  if (classes.length === 0) continue;
  trains.push({
    number: t.number,
    name: t.name,
    from: { code: t.from_station_code, city: fromCity, name: t.from_station_name },
    to: { code: t.to_station_code, city: toCity, name: t.to_station_name },
    departure: dep,
    arrival: arr,
    durationMinutes: (t.duration_h || 0) * 60 + (t.duration_m || 0),
    distanceKm: t.distance,
    classes,
    type: t.type,
  });
}
trains.sort((a, b) => a.from.city.localeCompare(b.from.city) || a.to.city.localeCompare(b.to.city));
console.log("trains snapshot:", trains.length);
write("indian-trains.json", {
  source: "https://github.com/datameet/railways (trains.json, NTES-derived open data)",
  retrievedAt,
  note: "Times, distances and class availability from the open dataset. Days-running and per-date availability are indicative.",
  trains,
});

/* ─────────────────────────── Airports ────────────────────────── */
const CITY_RENAME = { Madras: "Chennai", Bombay: "Mumbai", Calcutta: "Kolkata", Bangaluru: "Bangalore", Banglore: "Bangalore", Pondicherry: "Pondicherry", Trivandrum: "Trivandrum" };
const airports = [];
for (const line of fs.readFileSync("/tmp/opendata/airports.dat", "utf8").split("\n")) {
  const m = line.match(/^(\d+),"?(.*?)"?,"(.*?)","India","([A-Z]{3})","(.*?)",(-?[\d.]+),(-?[\d.]+),/);
  if (!m) continue;
  const [, , name, rawCity, iata, , lat, lon] = m;
  if (iata === "\\N" || !iata) continue;
  const city = CITY_RENAME[rawCity] ?? rawCity;
  airports.push({ iata, name: name.replace(/"/g, ""), city, lat: Number(lat), lon: Number(lon) });
}
// one entry per IATA (keep first)
const byIata = new Map();
for (const a of airports) if (!byIata.has(a.iata)) byIata.set(a.iata, a);
const airportList = [...byIata.values()];
console.log("india airports:", airportList.length);
write("airports-india.json", {
  source: "https://github.com/jpatokal/openflights (data/airports.dat, open database)",
  retrievedAt,
  airports: airportList,
});

/* ─────────────────────────── Airlines (real carriers) ─────────────────────── */
const AIRLINES = {
  "6E": "IndiGo", AI: "Air India", UK: "Vistara", SG: "SpiceJet",
  QP: "Akasa Air", IX: "Air India Express", "9I": "Alliance Air", G8: "Go First",
};

/* ─────────────────────────── Domestic routes ─────────────────────── */
const routes = [];
const seenRoute = new Set();
for (const line of fs.readFileSync("/tmp/opendata/routes.dat", "utf8").split("\n")) {
  const p = line.split(",");
  if (p.length < 5) continue;
  const [airline, , from, , to] = p;
  if (!AIRLINES[airline]) continue;
  if (!byIata.has(from) || !byIata.has(to)) continue;
  const key = `${airline}-${from}-${to}`;
  if (seenRoute.has(key)) continue;
  seenRoute.add(key);
  routes.push({ airline, from, to });
}
console.log("domestic routes:", routes.length);
write("routes-india.json", {
  source: "https://github.com/jpatokal/openflights (data/routes.dat, open database) — filtered to real Indian carriers",
  retrievedAt,
  airlines: AIRLINES,
  routes,
});
