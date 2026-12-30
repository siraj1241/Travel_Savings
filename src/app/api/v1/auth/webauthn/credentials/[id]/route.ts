import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import * as webauthn from "@/server/modules/auth/webauthn.service";

/** DELETE /api/v1/auth/webauthn/credentials/:id — forget a device. */
export const DELETE = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  webauthn.removeCredential(user, ctx.params.id);
  return ok({ removed: true }, "Device removed");
});
