import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { created, ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { publishRideSchema } from "@/server/modules/rides/ride.validation";
import { publishRide, myPublishedRides } from "@/server/modules/rides/ride.service";

/** POST /api/v1/rides — publish a ride (or save as draft with ?draft=true). */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const input = await validateBody(req, publishRideSchema);
  const asDraft = new URL(req.url).searchParams.get("draft") === "true";
  const entity = publishRide(user, input, asDraft);
  return created({ ride: entity }, asDraft ? "Draft saved" : "Ride published successfully");
});

/** GET /api/v1/rides — my published rides + their booking requests. */
export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok(myPublishedRides(user), "Published rides");
});
