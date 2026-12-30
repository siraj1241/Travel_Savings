import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { cancelRideBooking } from "@/server/modules/rides/ride.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const booking = cancelRideBooking(user, ctx.params.bookingId);
  return ok({ booking }, "Ride booking cancelled");
});
