import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { requireAdmin } from "@/server/middlewares/auth";
import { listUsers } from "@/server/modules/admin/admin.service";

export const GET = route(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const q = validateQuery(
    req,
    z.object({
      q: z.string().optional(),
      status: z.enum(["ALL", "ACTIVE", "SUSPENDED", "DEACTIVATED"]).default("ALL"),
      role: z.string().default("ALL"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  );
  const { items, meta } = listUsers(admin, q);
  return paginated(items, meta, "Users");
});
