import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { markAllRead } from "@/server/modules/notifications/notification.service";

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const result = markAllRead(user);
  return ok(result, "All notifications marked as read");
});
