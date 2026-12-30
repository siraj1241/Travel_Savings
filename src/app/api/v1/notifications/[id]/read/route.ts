import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { markRead } from "@/server/modules/notifications/notification.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const user = await requireUser(req);
  const notification = markRead(user, ctx.params.id);
  return ok({ notification }, "Marked as read");
});
