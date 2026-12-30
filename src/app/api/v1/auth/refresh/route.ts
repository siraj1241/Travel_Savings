import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { setAuthCookies, clearAuthCookies } from "@/server/common/cookies";
import { UnauthorizedError } from "@/server/common/errors";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  const token = req.cookies.get("ts_refresh")?.value;
  if (!token) throw new UnauthorizedError("No session to refresh");
  try {
    const result = await authService.refresh(token);
    return setAuthCookies(ok({ user: result.user }, "Session refreshed"), {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) return clearAuthCookies(ok({ user: null }, "Session expired"));
    throw err;
  }
});
