import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { adminCancelRide } from "@/server/modules/admin/admin.service";

export const POST = route(async (req: NextRequest, ctx) => {
  const admin = await requireAdmin(req);
  const ride = adminCancelRide(admin, ctx.params.rideId);
  return ok({ ride }, "Ride cancelled by admin");
});
