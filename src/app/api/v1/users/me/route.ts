import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { updateProfileSchema } from "@/server/modules/users/user.validation";
import { updateProfile } from "@/server/modules/users/user.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok({ user });
});

export const PATCH = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const patch = await validateBody(req, updateProfileSchema);
  const updated = updateProfile(user, patch);
  return ok({ user: updated }, "Profile updated");
});
