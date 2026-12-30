import type { NextRequest } from "next/server";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { myBookingsSchema } from "@/server/modules/bookings/booking.validation";
import { myBookings } from "@/server/modules/bookings/booking.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const q = validateQuery(req, myBookingsSchema);
  const { items, meta } = myBookings(user, q);
  return paginated(items, meta, "Your bookings");
});
