import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { registerSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:register", 10, 60_000);
  const input = await validateBody(req, registerSchema);
  const result = await authService.register(input);
  return ok(
    result,
    "Account created — please verify your email with the OTP sent to you",
  );
});
