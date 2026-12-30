import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { getCurrentUser } from "@/server/middlewares/auth";
import { clearSession } from "@/server/modules/chat/chat.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  clearSession(ctx.params.sessionId, user);
  return ok({ cleared: true }, "Conversation cleared");
});
