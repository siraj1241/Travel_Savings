import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok, created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { savedTravellerSchema } from "@/server/modules/users/user.validation";
import { addTraveller, listTravellers } from "@/server/modules/users/user.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok(listTravellers(user), "Saved travellers");
});

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const input = await validateBody(req, savedTravellerSchema);
  const traveller = addTraveller(user, input);
  return created(traveller, "Traveller saved");
});
