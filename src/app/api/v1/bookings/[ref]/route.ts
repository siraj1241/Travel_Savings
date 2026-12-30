import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { getBooking, validateBookingRef } from "@/server/modules/bookings/booking.service";

export const GET = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  validateBookingRef(ctx.params.ref);
  const booking = getBooking(user, ctx.params.ref);
  return ok({ booking });
});
