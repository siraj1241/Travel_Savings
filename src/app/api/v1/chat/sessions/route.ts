import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok, created } from "@/server/common/responses";
import { getCurrentUser } from "@/server/middlewares/auth";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { createSession, listSessions } from "@/server/modules/chat/chat.service";

export const GET = route(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  return ok(listSessions(user), "Your conversations");
});

export const POST = route(async (req: NextRequest) => {
  rateLimit(req, "chat:session", 30, 60_000);
  const user = await getCurrentUser(req);
  const session = createSession(user);
  return created(session, "Conversation started");
});
