import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { bookRideSchema } from "@/server/modules/rides/ride.validation";
import { bookRide } from "@/server/modules/rides/ride.service";
import { linkRideBooking } from "@/server/modules/bookings/booking.service";
import { findRideInstance } from "@/server/modules/rides/ride.repository";

/**
 * POST /api/v1/bookings/ride — request carpool seats AND create the
 * unified booking record so the ride appears in My Bookings, payment
 * history and cancellations like any other travel mode.
 */
export const POST = route(async (req: NextRequest) => {
  ensureInventory();
  const user = await requireUser(req);
  const input = await validateBody(req, bookRideSchema);
  const ride = findRideInstance(input.rideId, input.date);
  const result = bookRide(user, input);
  const booking = linkRideBooking(
    user,
    result.rideBooking,
    ride!,
    result.bookingRef,
  );
  return created(
    { booking, rideBooking: result.rideBooking, instant: result.instant },
    result.instant
      ? "Seat booked instantly — complete payment to confirm"
      : "Request sent to the driver — you'll be notified once accepted",
  );
});
