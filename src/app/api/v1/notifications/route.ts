import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { list, unreadCount } from "@/server/modules/notifications/notification.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok({ notifications: list(user), unread: unreadCount(user) }, "Notifications");
});
