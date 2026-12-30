import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok, created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { favouriteSchema } from "@/server/modules/users/user.validation";
import { addFavourite, listFavourites } from "@/server/modules/users/user.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok(listFavourites(user), "Favourite destinations");
});

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const input = await validateBody(req, favouriteSchema);
  const favourite = addFavourite(user, input);
  return created(favourite, "Added to favourites");
});
