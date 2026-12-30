import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { featuredRides } from "@/server/modules/rides/ride.service";

export const GET = route(async () => {
  return ok(featuredRides(), "Featured carpool rides");
});
