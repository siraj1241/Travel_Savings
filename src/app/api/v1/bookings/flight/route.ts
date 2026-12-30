import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { flightBookingSchema } from "@/server/modules/flights/flight.validation";
import { createFlightBooking } from "@/server/modules/bookings/booking.service";

export const POST = route(async (req: NextRequest) => {
  ensureInventory();
  const user = await requireUser(req);
  const input = await validateBody(req, flightBookingSchema);
  const booking = createFlightBooking(user, input);
  return created({ booking }, "Fare held for 15 minutes — complete the payment to confirm");
});
