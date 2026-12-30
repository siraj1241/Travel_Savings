import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { setAuthCookies } from "@/server/common/cookies";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { loginSchema } from "@/server/modules/auth/auth.validation";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "auth:login", 15, 60_000);
  const input = await validateBody(req, loginSchema);
  const clientKey =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const result = await authService.login(input, clientKey);
  return setAuthCookies(ok({ user: result.user }, "Signed in successfully"), {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
});
