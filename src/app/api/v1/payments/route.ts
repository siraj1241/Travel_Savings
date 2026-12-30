import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateQuery } from "@/server/middlewares/http";
import { paginated } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { paymentHistory } from "@/server/modules/payments/payment.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { page, limit } = validateQuery(
    req,
    z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(10) }),
  );
  const { items, total } = paymentHistory(user, page, limit);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  return paginated(items, {
    page,
    limit,
    offset: (page - 1) * limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }, "Payment history");
});
