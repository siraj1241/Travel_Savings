import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { cancelBookingSchema } from "@/server/modules/bookings/booking.validation";
import { cancelBooking, validateBookingRef } from "@/server/modules/bookings/booking.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  validateBookingRef(ctx.params.ref);
  const { reason } = await validateBody(req, cancelBookingSchema);
  const { booking, refundAmount } = cancelBooking(user, ctx.params.ref, reason);
  return ok(
    { booking, refundAmount },
    refundAmount > 0
      ? `Booking cancelled — ₹${refundAmount} will be refunded in 5-7 business days`
      : "Booking cancelled",
  );
});
