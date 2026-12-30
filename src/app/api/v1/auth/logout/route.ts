import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { clearAuthCookies } from "@/server/common/cookies";
import * as authService from "@/server/modules/auth/auth.service";

export const POST = route(async (req: NextRequest) => {
  authService.logout(req.cookies.get("ts_refresh")?.value);
  return clearAuthCookies(ok({ loggedOut: true }, "Signed out successfully"));
});
