import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/** GET /api/v1/auth/webauthn/credentials — devices enrolled for biometric sign-in. */
export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok(webauthn.listCredentials(user), "Enrolled devices");
});
