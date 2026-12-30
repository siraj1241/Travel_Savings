import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { updateComplaint } from "@/server/modules/admin/admin.service";

export const PATCH = route(async (req: NextRequest, ctx) => {
  const admin = await requireAdmin(req);
  const { status } = await validateBody(
    req,
    z.object({ status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]) }),
  );
  const complaint = updateComplaint(admin, ctx.params.id, status);
  return ok({ complaint }, "Complaint updated");
});
