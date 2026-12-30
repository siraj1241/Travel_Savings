import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { rateLimit } from "@/server/middlewares/rate-limit";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/** POST /api/v1/auth/webauthn/register/verify — store the enrolled credential. */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  rateLimit(req, "webauthn:register-verify", 10, 60_000);
  const { attestation, label } = await validateBody(
    req,
    z.object({
      attestation: z.object({ id: z.string(), rawId: z.string(), type: z.string(), response: z.object({ clientDataJSON: z.string() }) }).passthrough(),
      label: z.string().max(60).optional(),
    }),
  );
  const result = await webauthn.verifyRegistration(user, req, attestation as never, label);
  return created(result, "Device enrolled — fingerprint / Face ID sign-in is now enabled");
});
