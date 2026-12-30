import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { getStore } from "@/server/db/store";

/**
 * GET /api/v1/geo — searchable locations derived from the synced
 * open-data inventory (real train stations, real airports, real cities)
 * plus the carpool community's route locations.
 */
export const GET = route(async () => {
  ensureInventory();
  const store = getStore();
  // Carpool rides run to places the rail/air networks don't cover
  // (e.g. Coorg) — include their cities so the ride search can suggest them.
  const rideCities = [
    ...store.rideTemplates.flatMap((t) => [t.from, t.to]),
    ...store.rides.flatMap((r) => [r.from, r.to]),
  ];
  const cities = [...new Set([...store.geoCities, ...rideCities])].sort();
  return ok({
    cities,
    stations: store.geoStations,
    airports: store.geoAirports,
    source: store.inventorySource,
  }, "Locations from synced open data");
});
