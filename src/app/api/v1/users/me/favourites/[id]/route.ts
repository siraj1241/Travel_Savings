import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { removeFavourite } from "@/server/modules/users/user.service";

export const DELETE = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  removeFavourite(user, ctx.params.id);
  return ok({ removed: true }, "Removed from favourites");
});
