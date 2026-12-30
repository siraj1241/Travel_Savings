import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { getCurrentUser } from "@/server/middlewares/auth";
import { deleteSession } from "@/server/modules/chat/chat.service";

export const DELETE = route(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  deleteSession(ctx.params.sessionId, user);
  return ok({ deleted: true }, "Conversation deleted");
});
