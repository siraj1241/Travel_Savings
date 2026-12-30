import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { reviewSchema } from "@/server/modules/rides/ride.validation";
import { createRideReview } from "@/server/modules/rides/ride.service";

/** POST /api/v1/reviews — review a completed ride (eligibility enforced). */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { rideId, rating, comment } = await validateBody(req, reviewSchema);
  const review = createRideReview(user, rideId, rating, comment);
  return created(review, "Thanks for reviewing!");
});
