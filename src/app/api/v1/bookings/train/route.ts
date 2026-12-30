import type { NextRequest } from "next/server";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { trainBookingSchema } from "@/server/modules/trains/train.validation";
import { createTrainBooking } from "@/server/modules/bookings/booking.service";

export const POST = route(async (req: NextRequest) => {
  ensureInventory();
  const user = await requireUser(req);
  const input = await validateBody(req, trainBookingSchema);
  const booking = createTrainBooking(user, input);
  return created({ booking }, "Seats held for 15 minutes — availability is confirmed only at charting");
});
