import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { listOperators } from "@/server/modules/buses/bus.service";

export const GET = route(async () => {
  return ok(listOperators(), "Bus operators");
});
