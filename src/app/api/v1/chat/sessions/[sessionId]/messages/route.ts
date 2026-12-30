import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok, created } from "@/server/common/responses";
import { getCurrentUser } from "@/server/middlewares/auth";
import { rateLimit } from "@/server/middlewares/rate-limit";
import { sessionHistory, sendMessage } from "@/server/modules/chat/chat.service";

export const GET = route(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const result = sessionHistory(ctx.params.sessionId, user);
  return ok(result, "Conversation history");
});

export const POST = route(async (req: NextRequest, ctx) => {
  rateLimit(req, "chat:send", 20, 60_000);
  const user = await getCurrentUser(req);
  const { text } = await validateBody(
    req,
    z.object({ text: z.string().min(1, "Type a message").max(2000) }),
  );
  const result = await sendMessage(ctx.params.sessionId, user, text);
  return created(result, "Reply generated");
});
