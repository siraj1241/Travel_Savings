import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { bookingActionSchema } from "@/server/modules/rides/ride.validation";
import { actOnBooking } from "@/server/modules/rides/ride.service";

/** POST /api/v1/rides/bookings/:id — driver accepts or rejects a seat request. */
export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const { action } = await validateBody(req, bookingActionSchema);
  const booking = actOnBooking(user, ctx.params.bookingId, action);
  return ok({ booking }, action === "accept" ? "Request accepted" : "Request rejected");
});
