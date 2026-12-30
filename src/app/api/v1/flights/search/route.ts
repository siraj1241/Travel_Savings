import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateQuery } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { flightSearchSchema } from "@/server/modules/flights/flight.validation";
import { searchFlights } from "@/server/modules/flights/flight.service";

export const GET = route(async (req: NextRequest) => {
  ensureInventory();
  const q = validateQuery(req, flightSearchSchema);
  const { departures, returns } = searchFlights(q);
  return ok({ departures, returns }, "Flights fetched from live inventory");
});
