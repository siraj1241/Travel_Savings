import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { forgotPasswordSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:forgot", 8, 60_000);
  const { email } = await validateBody(req, forgotPasswordSchema);
  const result = authService.forgotPassword(email);
  // Uniform response — the API never reveals whether an account exists.
  return ok(
    result,
    "If an account exists for that email, a reset link is on its way",
  );
});
