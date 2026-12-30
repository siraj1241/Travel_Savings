import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { created, ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { bookRideSchema } from "@/server/modules/rides/ride.validation";
import { bookRide, myRideBookings, rideBookingsForDriver } from "@/server/modules/rides/ride.service";

/** POST /api/v1/rides/bookings — request/book seats on a carpool ride. */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const input = await validateBody(req, bookRideSchema);
  const result = bookRide(user, input);
  return created(
    {
      rideBooking: result.rideBooking,
      bookingRef: result.bookingRef,
      amount: result.amount,
      instant: result.instant,
    },
    result.instant
      ? "Seat booked instantly — complete payment to confirm"
      : "Request sent to the driver — you'll be notified once accepted",
  );
});

/** GET /api/v1/rides/bookings?scope=mine|driver — passenger or driver view. */
export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const scope = new URL(req.url).searchParams.get("scope") ?? "mine";
  if (scope === "driver") {
    return ok(rideBookingsForDriver(user), "Seat requests on your rides");
  }
  return ok(myRideBookings(user), "Your ride bookings");
});
