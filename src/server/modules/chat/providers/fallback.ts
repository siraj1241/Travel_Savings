import type { AiProvider, AiReply, AiTurn } from "./ai-provider";
import { searchBuses } from "@/server/modules/buses/bus.service";
import { searchTrains } from "@/server/modules/trains/train.service";
import { searchFlights } from "@/server/modules/flights/flight.service";
import { searchRides } from "@/server/modules/rides/ride.service";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { getStore } from "@/server/db/store";
import { dateAhead, durationLabel, todayISO } from "@/server/common/utils/datetime";
import { CITY_NAMES } from "@/constants/geo";
import { DESTINATION_GUIDES } from "@/constants/content";
import { cityDisplay } from "@/lib/format";

/**
 * Deterministic fallback assistant (used only when no AI provider is
 * configured). It is NOT a canned-response bot: every travel answer is
 * composed from LIVE application services — real search results, real
 * fares — so it can never invent availability or prices. Policy answers
 * (cancellation, refunds, publishing) are the platform's own documented
 * rules, which are facts of this product.
 *
 * The parser is deliberately forgiving of broken English:
 *   "i want bus bangalore to chennai"   → live bus search BLR→MAA
 *   "find car ride tomorrow"            → rides for tomorrow (asks route)
 *   "plan goa trip 3 days"              → 3-day Goa itinerary
 *   "how cancel my ticket"              → cancellation steps + user's refs
 * Misspellings ("bangaluru", "bombay", "channai") resolve through an
 * alias + fuzzy-prefix resolver against the synced open-data city list.
 */

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/* ── City resolution ─────────────────────────────────────────── */

/** Common alternate spellings, colonial names and codes → canonical name. */
const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  bangaluru: "Bengaluru",
  banglore: "Bengaluru",
  bangluru: "Bengaluru",
  blr: "Bengaluru",
  blore: "Bengaluru",
  sbc: "Bengaluru",
  madras: "Chennai",
  channai: "Chennai",
  chenai: "Chennai",
  mas: "Chennai",
  bombay: "Mumbai",
  bombai: "Mumbai",
  mumbay: "Mumbai",
  bom: "Mumbai",
  calcutta: "Kolkata",
  calcata: "Kolkata",
  kolkatta: "Kolkata",
  ccu: "Kolkata",
  mysuru: "Mysore",
  trichy: "Tiruchirappalli",
  tiruchirapalli: "Tiruchirappalli",
  pondy: "Pondicherry",
  puducherry: "Pondicherry",
  vizag: "Visakhapatnam",
  vskp: "Visakhapatnam",
  vishakhapatnam: "Visakhapatnam",
  trivandrum: "Thiruvananthapuram",
  tvm: "Thiruvananthapuram",
  cochin: "Kochi",
  calicut: "Kozhikode",
  gurgaon: "Gurugram",
  panjim: "Goa",
  panaji: "Goa",
  newdelhi: "Delhi",
  ndls: "Delhi",
  dli: "Delhi",
  jaipur: "Jaipur",
  jodhpur: "Jodhpur",
  shimla: "Shimla",
  manali: "Manali",
};

/** The pool of cities the synced open-data inventory actually knows. */
function cityPool(): string[] {
  ensureInventory();
  const store = getStore();
  const extra = [
    ...store.rideTemplates.flatMap((t) => [t.from, t.to]),
    ...store.rides.flatMap((r) => [r.from, r.to]),
  ];
  return [...new Set([...CITY_NAMES, ...(store.geoCities.length ? store.geoCities : CITY_NAMES), ...extra])];
}

/** Pick the spelling that the live inventory uses. Aliases resolve to
 *  modern display names ("Bengaluru") — bridge back to the pool spelling
 *  ("Bangalore") via the shared display map so searches actually hit. */
function canonicalize(pool: string[], name: string): string {
  if (pool.includes(name)) return name;
  return (
    pool.find((c) => c.toLowerCase() === name.toLowerCase()) ??
    pool.find((c) => cityDisplay(c).toLowerCase() === name.toLowerCase()) ??
    name
  );
}

interface CityMention {
  name: string;
  index: number;
}

/**
 * Find city mentions in order of appearance. Tries exact names first, then
 * aliases, then a fuzzy prefix pass so "bangalor" / "chennnai" still resolve.
 */
function resolveCities(text: string, pool: string[]): CityMention[] {
  const lower = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  const mentions: CityMention[] = [];
  const seen = new Set<string>();
  const add = (name: string, index: number) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    mentions.push({ name, index });
  };

  // 1. Full known names ("new delhi", "tiruchirappalli")
  const fullNames = [...pool].sort((a, b) => b.length - a.length);
  for (const city of fullNames) {
    const idx = lower.indexOf(` ${city.toLowerCase()} `);
    if (idx >= 0) add(canonicalize(pool, city), idx);
  }

  // 2. Alias / code words ("bangaluru", "mas", "pondy")
  for (const [alias, canonical] of Object.entries(CITY_ALIASES)) {
    const idx = lower.indexOf(` ${alias} `);
    if (idx >= 0) add(canonicalize(pool, canonical), idx);
  }

  // 3. Fuzzy prefixes for typos ("bangalor", "chennnai", "delhy")
  const words = lower.trim().split(/\s+/).filter((w) => w.length >= 4 && !seen.has(w));
  for (const w of words) {
    const hit = pool.find((c) => {
      const cl = c.toLowerCase();
      if (cl.length < 4) return false;
      return cl.startsWith(w) || (w.length >= 4 && w.startsWith(cl.slice(0, Math.max(4, cl.length - 2))));
    });
    if (hit) add(canonicalize(pool, hit), lower.indexOf(` ${w} `));
  }

  return mentions.sort((a, b) => a.index - b.index);
}

/* ── Date resolution ─────────────────────────────────────────── */

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** Best-effort spoken-date parsing; defaults to tomorrow. */
function parseDate(text: string): { iso: string; label: string } {
  const lower = text.toLowerCase();
  const today = todayISO();
  if (/\b(today|tonight|this evening|same day)\b/.test(lower)) return { iso: today, label: "today" };
  if (/\b(tomorrow|tommorow|tmrw|tomm|tmorow|next day)\b/.test(lower)) return { iso: dateAhead(1), label: "tomorrow" };
  if (/\bday after\b/.test(lower)) return { iso: dateAhead(2), label: "the day after tomorrow" };
  const isoMatch = lower.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const iso = isoMatch[0];
    if (!Number.isNaN(new Date(`${iso}T00:00:00`).getTime())) return { iso, label: iso };
  }
  const weekend = /\b(weekend|this saturday|saturday sunday)\b/.test(lower);
  if (weekend || WEEKDAYS.some((d) => new RegExp(`\\b${d}\\b`).test(lower))) {
    const day = WEEKDAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(lower));
    if (day >= 0) {
      const target = weekend && day === 0 ? 6 : day;
      const now = new Date();
      let diff = (target - now.getDay() + 7) % 7;
      if (diff === 0) diff = 7; // "next friday" is at least tomorrow
      const d = new Date();
      d.setDate(d.getDate() + diff);
      const iso = d.toISOString().slice(0, 10);
      return { iso, label: `next ${WEEKDAYS[target]}` };
    }
  }
  return { iso: dateAhead(1), label: "tomorrow" };
}

/* ── Mode detection ──────────────────────────────────────────── */

type Mode = "BUS" | "TRAIN" | "FLIGHT" | "RIDE";

const MODE_WORDS: Record<Mode, RegExp> = {
  BUS: /\b(bus|buses|volvo|sleeper bus|coach)\b/,
  TRAIN: /\b(train|trains|rail|railway|express|superfast|shatabdi|rajdhani|duronto|vande)\b/,
  FLIGHT: /\b(flight|flights|plane|aeroplane|airplane|air travel|fly)\b/,
  RIDE: /\b(ride|rides|carpool|car pool|car ride|car share|share (a |my )?car|blabla|blablacar|shared car|lift)\b/,
};

function detectMode(text: string): Mode | null {
  const lower = text.toLowerCase();
  const order: Mode[] = ["RIDE", "TRAIN", "FLIGHT", "BUS"];
  return order.find((m) => MODE_WORDS[m].test(lower)) ?? null;
}

/* ── Search helpers over live services ───────────────────────── */

interface RouteHit {
  mode: Mode;
  summary: string;
  fare: number | null;
}

function searchOne(mode: Mode, from: string, to: string, iso: string): { lines: string[]; best: number | null } {
  if (mode === "BUS") {
    const { items } = searchBuses({ from, to, date: iso, passengers: 1, sort: "departure", page: 1, limit: 3 });
    return {
      lines: items.map(
        (b) => `• ${b.operator.name} — ${b.busType}, departs ${b.departureTime}, ${durationLabel(b.durationMinutes)}, ${b.seatsAvailable} seats left, from ${inr(b.fare)}`,
      ),
      best: items.length ? Math.min(...items.map((b) => b.fare)) : null,
    };
  }
  if (mode === "TRAIN") {
    const { items } = searchTrains({ from, to, date: iso, class: "ALL", passengers: 1, sort: "departure", page: 1, limit: 3 });
    return {
      lines: items.map((t) => {
        const cls = t.classes[0];
        return `• Train ${t.number} ${t.name} — departs ${t.departureTime}, arrives ${t.arrivalTime}, ${cls?.name ?? ""} from ${cls ? inr(cls.fare) : "—"} (${cls?.availability === "AVAILABLE" ? `${cls.availableSeats} seats` : cls?.availability ?? "—"})`;
      }),
      best: items.length ? Math.min(...items.flatMap((t) => t.classes.map((c) => c.fare))) : null,
    };
  }
  if (mode === "FLIGHT") {
    const { departures } = searchFlights({ from, to, departDate: iso, trip: "oneway", cabin: "ECONOMY", passengers: 1, sort: "price", stops: "all", page: 1, limit: 3 });
    return {
      lines: departures.items.map((f) => `• ${f.airline} ${f.flightNumber} — ${f.departureTime}→${f.arrivalTime}, ${durationLabel(f.durationMinutes)}, ${inr(f.fare.ECONOMY.total)} total`),
      best: departures.items.length ? Math.min(...departures.items.map((f) => f.fare.ECONOMY.total)) : null,
    };
  }
  const { items } = searchRides({ from, to, date: iso, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 3 });
  return {
    lines: items.map((r) => `• ${r.driver.name} (${r.driver.rating}★) — ${r.departureTime}, ${r.seatsAvailable} seat(s), ${inr(r.pricePerSeat)}/seat, ${r.vehicle.make} ${r.vehicle.model}`),
    best: items.length ? Math.min(...items.map((r) => r.pricePerSeat)) : null,
  };
}

const MODE_LABEL: Record<Mode, string> = { BUS: "buses", TRAIN: "trains", FLIGHT: "flights", RIDE: "car rides" };

/** Search the asked mode; when it's empty, check the others honestly. */
function routeAnswer(mode: Mode, from: string, to: string, iso: string, label: string) {
  const primary = searchOne(mode, from, to, iso);
  const head = `Live ${MODE_LABEL[mode]} from ${from} to ${to} (${label}):\n\n`;
  if (primary.lines.length) {
    const tail =
      mode === "TRAIN"
        ? "\n\nHeads-up: train availability is indicative until the railway provider confirms at charting."
        : "";
    return {
      content: `${head}${primary.lines.join("\n")}${tail}`,
      suggestions: [
        `Cheapest way from ${from} to ${to}`,
        `Flights from ${from} to ${to}`,
        mode === "RIDE" ? "How does instant booking work?" : "How do I cancel a booking?",
      ],
    };
  }
  const others: RouteHit[] = [];
  for (const m of ["RIDE", "TRAIN", "BUS", "FLIGHT"] as Mode[]) {
    if (m === mode) continue;
    const r = searchOne(m, from, to, iso);
    if (r.lines.length) others.push({ mode: m, summary: `• ${MODE_LABEL[m]} available from ${r.best ? inr(r.best) : "—"}`, fare: r.best });
  }
  const alt = others.length ? `But I did find these for the same date:\n${others.map((o) => o.summary).join("\n")}` : "I couldn't find other options for that date either — try a different date or route.";
  return {
    content: `${head}No results in live inventory.\n\n${alt}`,
    suggestions: others.length
      ? others.map((o) => `Show me ${MODE_LABEL[o.mode]} from ${from} to ${to}`)
      : [`Bus from ${from} to ${to}`, `Rides from ${from} to ${to}`],
  };
}

/* ── Intent helpers ───────────────────────────────────────────── */

/** Pull the signed-in user's booking refs out of the injected live context. */
function userBookingRefs(liveContext: string): { ref: string; mode: string; status: string }[] {
  const matches = [...liveContext.matchAll(/\b(T[BDRF])-[0-9A-F]{6,}\b/g)].map((m) => m[0]);
  return matches.map((ref) => {
    const meta = liveContext.split("; ").find((s) => s.includes(ref)) ?? "";
    const mode = meta.match(/\((BUS|TRAIN|FLIGHT|RIDE),/) ?? [];
    const status = meta.match(/,\s*([A-Z_]+)\)/) ?? [];
    return { ref, mode: mode[1] ?? "", status: status[1] ?? "" };
  });
}

/* ── Provider ─────────────────────────────────────────────────── */

export class FallbackProvider implements AiProvider {
  name = "fallback";

  async complete(_system: string, _history: AiTurn[], message: string, liveContext = ""): Promise<AiReply> {
    const text = message.toLowerCase();
    const { iso, label } = parseDate(text);
    const pool = cityPool();
    const cities = resolveCities(message, pool);
    const route = cities.length >= 2 ? { from: cities[0].name, to: cities[1].name } : null;
    const mode = detectMode(text);

    const reply = this.answer(text, iso, label, pool, cities, route, mode, liveContext);
    return { ...reply, provider: this.name, tokensUsed: Math.ceil(message.length / 4) };
  }

  private answer(
    text: string,
    iso: string,
    label: string,
    pool: string[],
    cities: CityMention[],
    route: { from: string; to: string } | null,
    mode: Mode | null,
    liveContext: string,
  ): { content: string; suggestions: string[] } {
    /* ── Cancellations & refunds (with the user's real bookings) ── */
    if (/\b(cancel|cancellation|cancle|cancell|kansel|cncel|unbook)\b/.test(text)) {
      const refs = userBookingRefs(liveContext);
      const mine = refs.length
        ? `\n\nYour recent bookings I can see: ${refs.map((r) => `${r.ref} (${r.mode.toLowerCase()}, ${r.status.toLowerCase()})`).join(", ")} — open Dashboard → My bookings and hit Cancel on the one you mean.`
        : "";
      return {
        content: `Cancelling is quick: Dashboard → My bookings → pick the trip → Cancel.${mine}\n\nRefund tiers: 90% back 48h+ before departure, 75% within 12–48h, 50% within 12h, none inside 2h. Carpool bookings cancelled by the driver are always refunded 100%. Money lands back in 5–7 business days.`,
        suggestions: ["When will my refund arrive?", "Show my bookings", "Refund policy for trains"],
      };
    }
    if (/\b(refund|money back|paisa|when.*refund|refund.*status)\b/.test(text)) {
      return {
        content:
          "Refunds process automatically after cancellation — no support ticket needed. Track them live under Dashboard → Payments (Pending → Processed → credited). Expect the amount in your original payment method within 5–7 business days; driver-cancelled carpool rides refund 100% including the seat fee.",
        suggestions: ["How do I cancel a booking?", "My refund is late", "Cancellation charges"],
      };
    }

    /* ── Publish / driver questions ───────────────────────────── */
    if (/\b(publish|offer a ride|become a driver|my car|drive|post a ride)\b/.test(text)) {
      return {
        content:
          "Publishing a ride takes ~2 minutes: Rides → Publish a ride → 5 steps (route → schedule & vehicle → seats & price → preferences → review). Your phone must be verified first — it takes 30 seconds. Your ride then appears instantly in search. You keep 100% of the seat price — meel charges no commission.",
        suggestions: ["Ride safety rules", "How do payments work?", "Instant vs approved booking"],
      };
    }
    if (/\b(verify|verification|kyc|otp)\b/.test(text)) {
      return {
        content:
          "Verify email and phone from Dashboard → Profile. Phone verification is required before publishing rides or booking carpool seats — it keeps the community accountable. Verified drivers carry the ✔ badge you see on ride cards.",
        suggestions: ["How do I publish a ride?", "Is carpooling safe?"],
      };
    }
    if (/\b(baggage|luggage|bags|suitcase)\b/.test(text)) {
      return {
        content:
          "Flights: cabin 7kg + check-in 15kg on economy (airline-specific). Buses: 1–2 bags stowed in the luggage bay. Carpool luggage depends on the driver's rule shown on each ride (small/medium/large).",
        suggestions: ["Extra baggage fees?", "Find a flight"],
      };
    }
    if (/\b(support|contact|complain|complaint|problem with|issue)\b/.test(text)) {
      return {
        content:
          "Our 24×7 team is reachable from Help & Support → Raise a ticket, or call +91 80-4000-1234. For booking-specific issues, quote your booking reference (TB-/TR-/TF-/TD- followed by six characters) to speed things up.",
        suggestions: ["Raise a complaint", "Refund status"],
      };
    }

    /* ── Live searches: mode + route ───────────────────────────── */
    if (mode && route) {
      return routeAnswer(mode, route.from, route.to, iso, label);
    }
    if (mode && cities.length === 1) {
      const city = cities[0].name;
      return {
        content: `I can search ${MODE_LABEL[mode]} to ${city} — leaving from where? Tell me the starting city and I'll pull live options for ${label}.`,
        suggestions: [`${MODE_LABEL[mode].replace(/^./, (c) => c.toUpperCase())} from Bengaluru to ${city}`, `Cheapest way to ${city}`],
      };
    }
    if (mode && !cities.length) {
      return {
        content: `Sure — which route? For example “${MODE_LABEL[mode] === "buses" ? "bus bangalore to chennai" : mode === "RIDE" ? "ride from Bengaluru to Coorg tomorrow" : `find ${MODE_LABEL[mode]} from Mumbai to Delhi ${label}`}”.`,
        suggestions: [
          `Bus from Bengaluru to Chennai`,
          `Rides from Bengaluru to Coorg`,
          `Flights from Mumbai to Delhi`,
        ],
      };
    }

    /* ── Cheapest-way comparison (live) ───────────────────────── */
    if (/\b(cheapest|cheap|cheeper|budget|lowest|affordable|sasta|less money|fare comparison)\b/.test(text)) {
      if (route) {
        const hits: RouteHit[] = [];
        for (const m of ["RIDE", "TRAIN", "BUS", "FLIGHT"] as Mode[]) {
          const r = searchOne(m, route.from, route.to, iso);
          if (r.lines.length) hits.push({ mode: m, summary: `• ${MODE_LABEL[m]} — from ${r.best ? inr(r.best) : "—"}`, fare: r.best });
        }
        if (!hits.length) {
          return {
            content: `I couldn't find live options between ${route.from} and ${route.to} on ${iso}. Try a different date or a nearby city and I'll look again.`,
            suggestions: [`Bus from ${route.from} to ${route.to}`, `Rides from ${route.from} to ${route.to}`],
          };
        }
        hits.sort((a, b) => (a.fare ?? Infinity) - (b.fare ?? Infinity));
        return {
          content: `Cheapest ways ${route.from} → ${route.to} (${label}), from live inventory:\n\n${hits.map((h) => h.summary).join("\n")}\n\nCar rides are usually cheapest, flights fastest.`,
          suggestions: [`Show me ${MODE_LABEL[hits[0].mode]} ${route.from} to ${route.to}`, "Any discounts?"],
        };
      }
      return {
        content: "Tell me the route (e.g. “cheapest way to reach Goa from Mumbai”) and I'll compare live buses, trains, flights and car rides.",
        suggestions: ["Cheapest way to reach Goa from Mumbai", "Cheapest Bengaluru to Chennai"],
      };
    }

    /* ── Itinerary / destination planning ──────────────────────── */
    if (/\b(plan|itinerary|trip|visit|tour|days|holiday|vacation|weekend)\b/.test(text)) {
      const city = cities[0]?.name;
      const guide = city ? DESTINATION_GUIDES.find((g) => g.city.toLowerCase() === city.toLowerCase()) : undefined;
      const days = /\b(3|three)\b/.test(text) ? 3 : /\b(2|two)\b/.test(text) ? 2 : /\b(4|four)\b/.test(text) ? 4 : /\b(5|five)\b/.test(text) ? 5 : 3;
      if (guide) {
        const plan = guide.itinerary.slice(0, days);
        const lines = plan.map((p) => `Day ${p.day}: ${p.title}\n  ${p.details}`);
        return {
          content: `Here's a ${days}-day ${guide.city} plan (${guide.bestSeason}):\n\n${lines.join("\n")}\n\nEstimated budget: ${inr(guide.budgetPerDay)}/day per person excluding travel. Want live buses, trains, flights or car rides to ${guide.city}?`,
          suggestions: [`Rides to ${guide.city}`, `Bus to ${guide.city}`, `Cheapest way to ${guide.city}`],
        };
      }
      if (city) {
        return {
          content: `${city} is a great pick! I don't have a curated guide for it yet, but I can find live buses, trains, flights and car rides there — which do you prefer?`,
          suggestions: [`Flights to ${city}`, `Rides to ${city}`, `Bus to ${city}`],
        };
      }
      return {
        content: `I can plan trips to our featured destinations — ${DESTINATION_GUIDES.map((g) => g.city).join(", ")}. Which city, and how many days?`,
        suggestions: ["Plan a 3-day trip to Coorg", "2-day Pondicherry itinerary", "Weekend in Goa"],
      };
    }

    /* ── Destination suggestions ──────────────────────────────── */
    if (/\b(where|recommend|suggest|destination|places?|go somewhere)\b/.test(text)) {
      const guides = DESTINATION_GUIDES.slice(0, 5);
      const lines = guides.map((g) => `• ${g.city}, ${g.state} — ${g.tagline} (best ${g.bestSeason}, ~${inr(g.budgetPerDay)}/day)`);
      return {
        content: `Popular picks right now:\n\n${lines.join("\n")}\n\nTell me your city and I'll find live travel options to any of them.`,
        suggestions: guides.slice(0, 3).map((g) => `Plan a trip to ${g.city}`),
      };
    }

    /* ── Two cities, no mode → offer the modes ─────────────────── */
    if (route) {
      return {
        content: `Looks like you're travelling ${route.from} → ${route.to}. I can show live buses, trains, flights or car rides — which one?`,
        suggestions: [
          `Bus ${route.from} to ${route.to}`,
          `Trains ${route.from} to ${route.to}`,
          `Flights ${route.from} to ${route.to}`,
          `Rides ${route.from} to ${route.to}`,
        ],
      };
    }

    /* ── Greeting ─────────────────────────────────────────────── */
    if (/^(hi|hello|hey|namaste|hii+|yo|good (morning|evening|afternoon))\b/.test(text)) {
      return {
        content:
          "Hi! I'm Meel, your travel assistant. I can find live buses, trains, flights and car rides, plan itineraries, compare budgets and help with bookings or refunds. Plain English, typos and all — what are you planning?",
        suggestions: ["i want bus bangalore to chennai", "plan goa trip 3 days", "how cancel my ticket"],
      };
    }

    return {
      content:
        "I can help with live bus, train, flight and car ride searches, trip planning, budgets, and booking or refund questions — even in broken English. Try “i want bus bangalore to chennai” or “plan goa trip 3 days”.",
      suggestions: ["i want bus bangalore to chennai", "find car ride tomorrow", "plan goa trip 3 days", "how cancel my ticket"],
    };
  }
}
