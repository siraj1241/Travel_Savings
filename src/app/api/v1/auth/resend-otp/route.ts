import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { z } from "zod";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:otp-resend", 5, 60_000);
  const { email, purpose } = await validateBody(
    req,
    z.object({ email: z.string().email(), purpose: z.enum(["EMAIL", "PHONE"]).default("EMAIL") }),
  );
  const result = authService.resendOtp(email, purpose);
  return ok(result, "A new OTP has been sent");
});
