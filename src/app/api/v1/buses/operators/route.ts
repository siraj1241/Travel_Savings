import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { listOperators } from "@/server/modules/buses/bus.service";

export const GET = route(async () => {
  ensureInventory();
  return ok(listOperators(), "Bus operators");
});
