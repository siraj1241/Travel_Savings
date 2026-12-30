import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { uploadAvatar, deleteAvatar } from "@/server/modules/users/user.service";

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { dataUrl } = await validateBody(req, z.object({ dataUrl: z.string().min(30) }));
  const result = uploadAvatar(user, dataUrl);
  return ok(result, "Profile picture updated");
});

export const DELETE = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const result = deleteAvatar(user);
  return ok(result, "Profile picture removed");
});
