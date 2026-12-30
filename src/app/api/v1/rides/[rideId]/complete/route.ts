import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { completeRide } from "@/server/modules/rides/ride.service";
import { entityToRide } from "@/server/modules/rides/ride.repository";
import { ensureSeeded } from "@/server/db/seed";

export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const entity = completeRide(user, ctx.params.rideId);
  return ok({ ride: entityToRide(entity, ensureSeeded()) }, "Ride marked as completed");
});
