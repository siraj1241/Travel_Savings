import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { getStore } from "@/server/db/store";

/**
 * GET /api/v1/geo — searchable locations derived from the synced
 * open-data inventory (real train stations, real airports, real cities).
 */
export const GET = route(async () => {
  ensureInventory();
  const store = getStore();
  return ok({
    cities: store.geoCities,
    stations: store.geoStations,
    airports: store.geoAirports,
    source: store.inventorySource,
  }, "Locations from synced open data");
});
