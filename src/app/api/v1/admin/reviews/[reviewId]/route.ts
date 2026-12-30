import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { deleteReview } from "@/server/modules/admin/admin.service";

export const DELETE = route(async (req: NextRequest, ctx) => {
  const admin = await requireAdmin(req);
  deleteReview(admin, ctx.params.reviewId);
  return ok({ deleted: true }, "Review removed");
});
