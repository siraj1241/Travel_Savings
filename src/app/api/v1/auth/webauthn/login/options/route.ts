import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { rateLimit } from "@/server/middlewares/rate-limit";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/** POST /api/v1/auth/webauthn/login/options — biometric sign-in challenge. */
export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "webauthn:login", 20, 60_000);
  const result = await webauthn.authenticationOptions(req);
  return ok(result, "Follow the device prompt");
});
