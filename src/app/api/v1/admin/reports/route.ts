import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { reports } from "@/server/modules/admin/admin.service";

export const GET = route(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  return ok(reports(admin), "Platform reports");
});
