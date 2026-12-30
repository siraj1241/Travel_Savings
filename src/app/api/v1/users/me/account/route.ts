import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { clearAuthCookies } from "@/server/common/cookies";
import { ValidationError } from "@/server/common/errors";
import { requireUser } from "@/server/middlewares/auth";
import { deactivateAccount, deleteAccount } from "@/server/modules/users/user.service";

/** POST /api/v1/users/me/account {action:"deactivate"} */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { action } = await validateBody(req, z.object({ action: z.enum(["deactivate"]) }));
  if (action !== "deactivate") {
    throw new ValidationError([{ path: "action", message: "Unsupported action" }]);
  }
  deactivateAccount(user);
  return clearAuthCookies(ok({ done: true }, "Your account has been deactivated. Sign in again to reactivate."));
});

/** DELETE /api/v1/users/me/account — permanent deletion with safeguards. */
export const DELETE = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  deleteAccount(user);
  return clearAuthCookies(ok({ done: true }, "Your account has been deleted. We're sorry to see you go."));
});
