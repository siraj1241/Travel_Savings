import type { NextRequest } from "next/server";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { rideSearchSchema } from "@/server/modules/rides/ride.validation";
import { searchRides } from "@/server/modules/rides/ride.service";

export const GET = route(async (req: NextRequest) => {
  const q = validateQuery(req, rideSearchSchema);
  const { items, meta } = searchRides(q);
  return paginated(items, meta, "Rides fetched from live inventory");
});
