import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { setAuthCookies } from "@/server/common/cookies";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { issueTokens } from "@/server/modules/auth/auth.service";
import { ensureSeeded } from "@/server/db/seed";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/**
 * POST /api/v1/auth/webauthn/login/verify — verify the biometric assertion
 * and issue JWT session cookies (access + rotating refresh token).
 */
export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "webauthn:login-verify", 20, 60_000);
  const { assertion } = await validateBody(
    req,
    z.object({
      assertion: z.object({ id: z.string(), rawId: z.string(), type: z.string(), response: z.object({ clientDataJSON: z.string() }) }).passthrough(),
    }),
  );
  const { user, dbUser } = await webauthn.verifyAuthentication(req, assertion as never);
  const db = ensureSeeded();
  const tokens = await issueTokens(dbUser, db);
  return setAuthCookies(ok({ user }, "Signed in with biometrics"), tokens);
});
