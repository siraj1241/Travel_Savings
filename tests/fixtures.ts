import { seedStore } from "@/server/db/seed";
import { getStore } from "@/server/db/store";
import { materializeAll, type OpenDataPayload } from "@/server/integrations/open-data/materialize";

/**
 * Test fixtures — a small controlled OPEN-DATA payload. Tests materialize
 * the inventory exactly the way production does (materializeAll), just
 * from fixture data instead of the live open datasets.
 */

export const FIXTURE_PAYLOAD: OpenDataPayload = {
  airports: [
    { iata: "BLR", name: "Kempegowda Intl", city: "Bangalore", lat: 13.1986, lon: 77.7066 },
    { iata: "MAA", name: "Chennai Intl", city: "Chennai", lat: 12.9941, lon: 80.1709 },
    { iata: "DEL", name: "Indira Gandhi Intl", city: "Delhi", lat: 28.5562, lon: 77.1 },
    { iata: "BOM", name: "Chhatrapati Shivaji Intl", city: "Mumbai", lat: 19.0896, lon: 72.8656 },
  ],
  airlines: { "6E": "IndiGo", AI: "Air India" },
  routes: [
    { airline: "6E", from: "BLR", to: "MAA" },
    { airline: "AI", from: "BOM", to: "DEL" },
  ],
  trains: [
    {
      // Real train — materializes with a NOT_AVAILABLE class (3A) for refusal tests.
      number: "12295",
      name: "SANGHAMITRA EXPRESS",
      from: { code: "SBC", city: "Bangalore", name: "KSR BENGALURU" },
      to: { code: "MAS", city: "Chennai", name: "MGR CHENNAI CENTRAL" },
      departure: "09:00",
      arrival: "15:30",
      durationMinutes: 390,
      distanceKm: 362,
      classes: ["SL", "3A", "2A"],
      type: "SF",
    },
    {
      // Real train (Brindavan Express) — materializes with all classes AVAILABLE.
      number: "12675",
      name: "BRINDAVAN EXPRESS",
      from: { code: "SBC", city: "Bangalore", name: "KSR BENGALURU" },
      to: { code: "MAS", city: "Chennai", name: "MGR CHENNAI CENTRAL" },
      departure: "07:50",
      arrival: "13:35",
      durationMinutes: 345,
      distanceKm: 362,
      classes: ["SL", "3A", "2A"],
      type: "SF",
    },
    {
      number: "12163",
      name: "DADAR CHENNAI EXPRESS",
      from: { code: "DR", city: "Mumbai", name: "DADAR" },
      to: { code: "MAS", city: "Chennai", name: "MGR CHENNAI CENTRAL" },
      departure: "20:30",
      arrival: "19:45",
      durationMinutes: 1395,
      distanceKm: 1284,
      classes: ["SL", "3A", "2A", "1A"],
      type: "Exp",
    },
  ],
};

/** Reset the store: seeded users/rides + materialized fixture inventory. */
export function resetStoreWithFixtures(): void {
  const fresh = seedStore();
  const g = globalThis as typeof globalThis & { __travelSaverDb?: ReturnType<typeof seedStore> };
  g.__travelSaverDb = fresh;
  const result = materializeAll(FIXTURE_PAYLOAD);
  fresh.busSchedules = result.buses;
  fresh.trainSchedules = result.trains;
  fresh.flightSchedules = result.flights;
  fresh.geoCities = result.cities;
  fresh.inventorySource = "test-fixture";
  fresh.inventorySyncedAt = new Date().toISOString();
}

export { getStore };
