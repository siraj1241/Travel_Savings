import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { clearAuthCookies } from "@/server/common/cookies";
import { changePasswordSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { currentPassword, newPassword } = await validateBody(req, changePasswordSchema);
  const result = await authService.changePassword(user.id, currentPassword, newPassword);
  // Password change invalidates all sessions — force fresh sign-in.
  return clearAuthCookies(ok(result, "Password changed — please sign in again"));
});
