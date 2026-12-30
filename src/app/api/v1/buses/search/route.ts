import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { busSearchSchema } from "@/server/modules/buses/bus.validation";
import { searchBuses } from "@/server/modules/buses/bus.service";

export const GET = route(async (req: NextRequest) => {
  ensureInventory();
  const q = validateQuery(req, busSearchSchema);
  const { items, meta } = searchBuses(q);
  return paginated(items, meta, "Buses fetched from live inventory");
});
