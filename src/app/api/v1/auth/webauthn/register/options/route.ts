import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { rateLimit } from "@/server/middlewares/rate-limit";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/** POST /api/v1/auth/webauthn/register/options — enroll this device's biometrics. */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  rateLimit(req, "webauthn:register", 10, 60_000);
  const { label } = await validateBody(req, z.object({ label: z.string().max(60).optional() }));
  const result = await webauthn.registrationOptions(user, req);
  return ok(result, "Follow the device prompt to enroll");
});
