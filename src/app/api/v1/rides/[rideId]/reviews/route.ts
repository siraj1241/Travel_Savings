import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rideReviews } from "@/server/modules/rides/ride.service";

export const GET = route(async (_req: NextRequest, ctx) => {
  return ok(rideReviews(ctx.params.rideId), "Ride reviews");
});
