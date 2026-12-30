import type { NextRequest } from "next/server";
import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { refundHistory } from "@/server/modules/payments/payment.service";

export const GET = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  return ok(refundHistory(user), "Refund history");
});
