import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { clearAuthCookies } from "@/server/common/cookies";
import * as authService from "@/server/modules/auth/auth.service";

/** DELETE /api/v1/auth/sessions — log out from all devices. */
export const DELETE = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  authService.logoutAll(user.id);
  return clearAuthCookies(ok({ signedOutEverywhere: true }, "Signed out from all devices"));
});
