import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { setUserRole } from "@/server/modules/admin/admin.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const admin = await requireAdmin(req);
  const { role } = await validateBody(
    req,
    z.object({ role: z.enum(["USER", "ADMIN", "OPERATIONS", "SUPPORT", "FINANCE", "SUPER_ADMIN"]) }),
  );
  const user = setUserRole(admin, ctx.params.id, role);
  return ok({ user }, "Role updated");
});
