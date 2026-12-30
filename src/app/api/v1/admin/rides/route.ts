import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { listRides } from "@/server/modules/admin/admin.service";

export const GET = route(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const q = validateQuery(
    req,
    z.object({
      status: z.enum(["ALL", "DRAFT", "PUBLISHED", "FULL", "CANCELLED", "COMPLETED"]).default("ALL"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  );
  const { items, meta } = listRides(admin, q);
  return paginated(items, meta, "Rides");
});
