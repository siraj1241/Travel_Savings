import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody, validateQuery } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { updateRideSchema } from "@/server/modules/rides/ride.validation";
import { getRideDetail, rideReviews, updateRide } from "@/server/modules/rides/ride.service";
import { entityToRide } from "@/server/modules/rides/ride.repository";
import { ensureSeeded } from "@/server/db/seed";

export const GET = route(async (req: NextRequest, ctx) => {
  const { date } = validateQuery(
    req,
    z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }),
  );
  const { ride, reviews } = getRideDetail(ctx.params.rideId, date);
  return ok({ ride, reviews }, "Ride details");
});

export const PATCH = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const patch = await validateBody(req, updateRideSchema);
  const entity = updateRide(user, ctx.params.rideId, patch);
  const db = ensureSeeded();
  return ok({ ride: entityToRide(entity, db) }, "Ride updated");
});
