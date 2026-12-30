import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { verifyOtpSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:otp-verify", 20, 60_000);
  const input = await validateBody(req, verifyOtpSchema);
  const result = await authService.verifyOtp(input);
  return ok(result, "Verification successful");
});
