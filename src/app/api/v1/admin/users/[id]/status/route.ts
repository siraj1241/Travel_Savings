import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { setUserStatus } from "@/server/modules/admin/admin.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const admin = await requireAdmin(req);
  const { status } = await validateBody(req, z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) }));
  const user = setUserStatus(admin, ctx.params.id, status);
  return ok({ user }, status === "SUSPENDED" ? "User suspended" : "User reactivated");
});
