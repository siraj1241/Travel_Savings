import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { resetPasswordSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:reset", 10, 60_000);
  const input = await validateBody(req, resetPasswordSchema);
  const result = await authService.resetPassword(input);
  return ok(result, "Password updated — sign in with your new password");
});
