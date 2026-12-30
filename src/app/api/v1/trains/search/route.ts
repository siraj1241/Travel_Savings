import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { trainSearchSchema } from "@/server/modules/trains/train.validation";
import { searchTrains } from "@/server/modules/trains/train.service";

export const GET = route(async (req: NextRequest) => {
  ensureInventory();
  const q = validateQuery(req, trainSearchSchema);
  const { items, meta } = searchTrains(q);
  return paginated(items, meta, "Trains fetched — availability is indicative");
});
