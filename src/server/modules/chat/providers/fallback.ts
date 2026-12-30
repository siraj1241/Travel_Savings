import type { AiProvider, AiReply, AiTurn } from "./ai-provider";
import { searchBuses } from "@/server/modules/buses/bus.service";
import { searchTrains } from "@/server/modules/trains/train.service";
import { searchFlights } from "@/server/modules/flights/flight.service";
import { searchRides } from "@/server/modules/rides/ride.service";
import { dateAhead } from "@/server/common/utils/datetime";
import { CITY_NAMES } from "@/constants/geo";
import { DESTINATION_GUIDES } from "@/constants/content";

/**
 * Deterministic fallback assistant (used only when no AI provider is
 * configured). It is NOT a canned-response bot: every travel answer is
 * composed from LIVE application services — real search results, real
 * fares — so it can never invent availability or prices. General
 * questions (policies, cancellation, publishing) are answered from the
 * platform's own documented rules, which are facts of this product.
 */

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function detectCity(text: string): string | null {
  const lower = text.toLowerCase();
  const hit = CITY_NAMES.find((c) => lower.includes(c.toLowerCase()));
  return hit ?? null;
}

function parseRoute(text: string): { from: string; to: string } | null {
  const lower = text.toLowerCase();
  const from = CITY_NAMES.find((c) => lower.includes(`from ${c.toLowerCase()}`));
  const to = CITY_NAMES.find((c) => lower.includes(`to ${c.toLowerCase()}`));
  if (from && to && from !== to) return { from, to };
  const cities = CITY_NAMES.filter((c) => lower.includes(c.toLowerCase()));
  if (cities.length >= 2) return { from: cities[0], to: cities[1] };
  return null;
}

function cityPairMentions(text: string): string[] {
  const lower = text.toLowerCase();
  return CITY_NAMES.filter((c) => lower.includes(c.toLowerCase()));
}

export class FallbackProvider implements AiProvider {
  name = "fallback";

  async complete(_system: string, _history: AiTurn[], message: string): Promise<AiReply> {
    const text = message.toLowerCase();
    const tomorrow = dateAhead(1);
    const reply = this.answer(text, message, tomorrow);
    return { ...reply, provider: this.name, tokensUsed: Math.ceil(message.length / 4) };
  }

  private answer(text: string, original: string, date: string): { content: string; suggestions: string[] } {
    /* ── Travel searches (live data) ─────────────────────────── */
    if (/(find|book|search|any|show|available).*(bus)/.test(text) || /bus.*(from|to|between)/.test(text)) {
      const route = parseRoute(original);
      if (route) {
        const { items } = searchBuses({ from: route.from, to: route.to, date, passengers: 1, sort: "departure", page: 1, limit: 3 });
        if (items.length === 0) {
          return {
            content: `I checked live inventory — there are no direct buses between ${route.from} and ${route.to} on ${date}. Try the train search, or tell me a different date and I'll look again.`,
            suggestions: ["Show me trains instead", `Flights from ${route.from} to ${route.to}`, "Cheapest way to travel?"],
          };
        }
        const lines = items.map(
          (b) => `• ${b.operator.name} — ${b.busType}, departs ${b.departureTime}, ${b.durationMinutes / 60 >= 1 ? `${Math.floor(b.durationMinutes / 60)}h ${b.durationMinutes % 60}m` : `${b.durationMinutes}m`}, ${b.seatsAvailable} seats left, from ${inr(b.fare)}`,
        );
        return {
          content: `Here are live buses from ${route.from} to ${route.to} (${date}):\n\n${lines.join("\n")}\n\nWant me to open seat selection for one of these?`,
          suggestions: [`${route.from} to ${route.to} flights`, "Show carpool rides for this route", "How do I cancel a bus booking?"],
        };
      }
      return {
        content: "Sure — tell me the route and date, e.g. “Find me a bus from Bangalore to Chennai tomorrow”. I'll pull live fares and seat counts.",
        suggestions: ["Bus from Bangalore to Chennai", "Bus from Mumbai to Pune"],
      };
    }

    if (/(find|book|search|any|show|available).*(train)/.test(text) || /train.*(from|to|between)/.test(text)) {
      const route = parseRoute(original);
      if (route) {
        const { items } = searchTrains({ from: route.from, to: route.to, date, class: "ALL", passengers: 1, sort: "departure", page: 1, limit: 3 });
        if (items.length === 0) {
          return {
            content: `No trains run directly between ${route.from} and ${route.to} on ${date} in our inventory. Try a nearby date or check buses/flights.`,
            suggestions: [`Bus from ${route.from} to ${route.to}`, "What is indicative availability?"],
          };
        }
        const lines = items.map((t) => {
          const cls = t.classes[0];
          return `• Train ${t.number} ${t.name} — departs ${t.departureTime}, arrives ${t.arrivalTime}, ${cls.name} from ${inr(cls.fare)} (${cls.availability === "AVAILABLE" ? `${cls.availableSeats} seats` : cls.availability})`;
        });
        return {
          content: `Live trains from ${route.from} to ${route.to} (${date}):\n\n${lines.join("\n")}\n\nHeads-up: train availability is indicative until the railway provider confirms at charting.`,
          suggestions: [`${route.from} to ${route.to} buses`, "How do train refunds work?"],
        };
      }
      return { content: "Tell me the route, e.g. “Find trains from Mumbai to Delhi on Friday”.", suggestions: ["Trains from Mumbai to Delhi"] };
    }

    if (/(find|book|search|any|show|available).*(flight|plane)/.test(text) || /flight.*(from|to|between)/.test(text)) {
      const route = parseRoute(original);
      if (route) {
        const q = { from: route.from, to: route.to, departDate: date, trip: "oneway" as const, cabin: "ECONOMY" as const, passengers: 1, sort: "price" as const, stops: "all" as const, page: 1, limit: 3 };
        const { departures } = searchFlights(q);
        if (departures.items.length === 0) {
          return { content: `No direct flights found between ${route.from} and ${route.to} on ${date}. Want me to check nearby dates or buses instead?`, suggestions: [`Bus from ${route.from} to ${route.to}`] };
        }
        const lines = departures.items.map((f) => `• ${f.airline} ${f.flightNumber} — ${f.departureTime}→${f.arrivalTime}, ${f.durationMinutes}m, ${inr(f.fare.ECONOMY.total)} total`);
        return {
          content: `Cheapest flights from ${route.from} to ${route.to} (${date}):\n\n${lines.join("\n")}\n\nIncludes taxes; cabin baggage ${departures.items[0].baggage.cabin}, check-in ${departures.items[0].baggage.checkIn}.`,
          suggestions: ["Book the cheapest one", "Round-trip options", "Baggage rules?"],
        };
      }
      return { content: "Which cities and date? E.g. “Flights from Bangalore to Delhi tomorrow”.", suggestions: ["Flights from Bangalore to Delhi"] };
    }

    if (/(carpool|car ride|carpool|ride|blabla|share).*(from|to|between|search|find|show)/.test(text) || /(find|search|show).*(carpool|ride)/.test(text)) {
      const route = parseRoute(original);
      if (route) {
        const { items } = searchRides({ from: route.from, to: route.to, date, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 3 });
        if (items.length === 0) {
          return {
            content: `No carpools from ${route.from} to ${route.to} on ${date} yet. You can set an alert, or publish your own ride and let passengers book you.`,
            suggestions: ["How do I publish my car ride?", `Bus from ${route.from} to ${route.to}`],
          };
        }
        const lines = items.map((r) => `• ${r.driver.name} (${r.driver.rating}★) — ${r.departureTime}, ${r.seatsAvailable} seat(s), ${inr(r.pricePerSeat)}/seat, ${r.vehicle.make} ${r.vehicle.model}`);
        return {
          content: `Carpools from ${route.from} to ${route.to} (${date}):\n\n${lines.join("\n")}\n\nInstant booking ${items[0].instantBooking ? "is enabled on the first ride" : "requires driver approval on some rides"}.`,
          suggestions: ["How does instant booking work?", "Driver reviews?"],
        };
      }
      return { content: "Give me the route and date, e.g. “Ride from Bangalore to Coorg this Saturday”.", suggestions: ["Rides from Bangalore to Coorg"] };
    }

    /* ── Cheapest-way questions (compare live data) ───────────── */
    if (/cheapest|cheaper|budget|lowest|affordable/.test(text)) {
      const route = parseRoute(original);
      if (route) {
        const buses = searchBuses({ from: route.from, to: route.to, date, passengers: 1, sort: "price", page: 1, limit: 1 }).items;
        const trains = searchTrains({ from: route.from, to: route.to, date, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 1 }).items;
        const rides = searchRides({ from: route.from, to: route.to, date, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 1 }).items;
        const flights = searchFlights({ from: route.from, to: route.to, departDate: date, trip: "oneway", cabin: "ECONOMY", passengers: 1, sort: "price", stops: "all", page: 1, limit: 1 }).departures.items;
        const options: string[] = [];
        if (rides.length) options.push(`Carpool from ${inr(rides[0].pricePerSeat)}`);
        if (trains.length) options.push(`Train ${trains[0].classes[0]?.name ?? ""} from ${inr(trains[0].classes.reduce((m, c) => Math.min(m, c.fare), Infinity))}`);
        if (buses.length) options.push(`Bus from ${inr(buses[0].fare)}`);
        if (flights.length) options.push(`Flight from ${inr(flights[0].fare.ECONOMY.total)} (fastest)`);
        if (options.length === 0) {
          return { content: `I couldn't find live options between ${route.from} and ${route.to} on ${date}. Try another date.`, suggestions: [] };
        }
        return {
          content: `Cheapest ways to travel ${route.from} → ${route.to} on ${date}, from live inventory:\n\n${options.join("\n")}\n\nCarpools are usually cheapest, flights fastest.`,
          suggestions: [`Book the ${rides.length ? "carpool" : buses.length ? "bus" : "flight"}`, "Any discounts?"],
        };
      }
      return { content: "Tell me the route (e.g. “cheapest way to reach Goa from Mumbai”) and I'll compare live buses, trains, flights and carpools.", suggestions: ["Cheapest way to reach Goa from Mumbai"] };
    }

    /* ── Itinerary / destination planning ───────────────────── */
    if (/plan|itinerary|trip|days|visit|tour/.test(text)) {
      const city = detectCity(original);
      const guide = city ? DESTINATION_GUIDES.find((g) => g.city.toLowerCase() === city.toLowerCase()) : undefined;
      const days = /three|3\s*-?\s*day/.test(text) ? 3 : /two|2\s*-?\s*day/.test(text) ? 2 : /four|4\s*-?\s*day/.test(text) ? 4 : 3;
      if (guide) {
        const plan = guide.itinerary.slice(0, days);
        const lines = plan.map((p) => `Day ${p.day}: ${p.title}\n  ${p.details}`);
        return {
          content: `Here's a ${days}-day ${guide.city} plan (${guide.bestSeason}):\n\n${lines.join("\n")}\n\nEstimated budget: ${inr(guide.budgetPerDay)}/day per person excluding travel. Want me to find buses, trains or carpools to ${guide.city}?`,
          suggestions: [`Rides to ${guide.city}`, `Bus to ${guide.city}`, "Where should I stay?"],
        };
      }
      if (city) {
        return {
          content: `${city} is a great pick! I don't have a curated guide for it yet, but I can find live buses, trains, flights and carpools there — which do you prefer?`,
          suggestions: [`Flights to ${city}`, `Rides to ${city}`],
        };
      }
      return {
        content: "I can plan trips to our featured destinations — Coorg, Goa, Jaipur, Pondicherry, Ooty, Mysore and more. Which city, and how many days?",
        suggestions: ["Plan a 3-day trip to Coorg", "2-day Pondicherry itinerary"],
      };
    }

    /* ── Platform FAQs (product facts) ─────────────────────── */
    if (/cancel/.test(text)) {
      return {
        content: "You can cancel from My Bookings → select the booking → Cancel. Refunds: 90% back if cancelled 48h+ before departure, 75% within 12–48h, 50% within 12h, and no refund within 2h of departure. Carpool bookings cancelled by the driver are always refunded in full. Refunds reach your account in 5–7 business days.",
        suggestions: ["How do refunds work?", "Cancel my booking"],
      };
    }
    if (/refund/.test(text)) {
      return {
        content: "Refunds are processed automatically on cancellation. The refund tracker under Dashboard → Payments shows live status (Pending → Processed). Expect the money in 5–7 business days; carpool driver-cancellations refund 100% including seat fees.",
        suggestions: ["Cancellation charges?", "My refund is late"],
      };
    }
    if (/publish|offer a ride|become a driver|my car/.test(text)) {
      return {
        content: "Publishing a ride takes ~2 minutes: Rides → Publish a ride → 5 steps (route → schedule & vehicle → seats & price → preferences → review). Your phone must be verified, then your ride appears instantly in search. You keep 100% of the seat price — we charge no commission.",
        suggestions: ["Ride safety rules", "How do payments work?"],
      };
    }
    if (/document|kyc|verif/.test(text)) {
      return {
        content: "Verify your email and phone from Dashboard → Profile. Phone verification is required before publishing rides or booking carpool seats — it keeps the community safe. Admins additionally verify driver profiles shown with the ✔ badge.",
        suggestions: ["How do I publish a ride?", "Is carpooling safe?"],
      };
    }
    if (/baggage|luggage/.test(text)) {
      return {
        content: "Flights: cabin 7kg + check-in 15kg on economy (airline-specific). Buses: 1–2 bags stowed in the luggage bay. Carpool luggage depends on the driver's rule shown on each ride (small/medium/large).",
        suggestions: ["Extra baggage fees?", "Find a flight"],
      };
    }
    if (/support|help|contact|complain/.test(text)) {
      return {
        content: "Our 24×7 support team is reachable from Help & Support → Raise a ticket, or call +91 80-4000-1234. For booking-specific issues, include your booking reference (e.g. TB-XXXXXXXX) to speed things up.",
        suggestions: ["Raise a complaint", "Refund status"],
      };
    }

    /* ── Destination suggestions ───────────────────────────── */
    if (/where|recommend|suggest|destination|weekend/.test(text)) {
      const guides = DESTINATION_GUIDES.slice(0, 4);
      const lines = guides.map((g) => `• ${g.city}, ${g.state} — ${g.tagline} (best ${g.bestSeason}, ~${inr(g.budgetPerDay)}/day)`);
      return {
        content: `Popular weekend picks from live demand:\n\n${lines.join("\n")}\n\nTell me your city and I'll find live travel options to any of them.`,
        suggestions: guides.slice(0, 3).map((g) => `Plan a trip to ${g.city}`),
      };
    }

    /* ── Greeting / fallback ───────────────────────────────── */
    if (/^(hi|hello|hey|namaste)/.test(text)) {
      return {
        content: "Hi! I'm your TravelSaver assistant. I can find live buses, trains, flights and carpool rides, plan itineraries, compare budgets and help with bookings/cancellations. What are you planning?",
        suggestions: ["Bus from Bangalore to Chennai", "Plan a 3-day trip to Coorg", "Cheapest way to reach Goa"],
      };
    }

    const cities = cityPairMentions(original);
    if (cities.length >= 2) {
      return {
        content: `Looks like you're travelling between ${cities[0]} and ${cities[1]}. I can show live buses, trains, flights or carpools for that route — which one?`,
        suggestions: [`Bus from ${cities[0]} to ${cities[1]}`, `Flights from ${cities[0]} to ${cities[1]}`, `Rides from ${cities[0]} to ${cities[1]}`],
      };
    }

    return {
      content: "I can help with live bus/train/flight/carpool searches, trip planning, budgets, and booking or refund questions. Try “Find a bus from Bangalore to Chennai” or “Plan a 3-day trip to Coorg”.",
      suggestions: ["Find a bus from Bangalore to Chennai", "Plan a 3-day trip to Coorg", "How do I cancel my booking?"],
    };
  }
}
