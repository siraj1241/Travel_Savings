import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok, created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { rideMessageSchema } from "@/server/modules/rides/ride.validation";
import { addRideMessage, rideThread } from "@/server/modules/rides/ride.service";

/** GET — conversation with the counterpart of this ride booking. */
export const GET = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  return ok(rideThread(user, ctx.params.bookingId));
});

/** POST — send a message in the booking's chat thread. */
export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const { text } = await validateBody(req, rideMessageSchema);
  const message = addRideMessage(user, ctx.params.bookingId, text);
  return created(message, "Message sent");
});
