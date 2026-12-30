import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { created } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { createOrderSchema } from "@/server/modules/payments/payment.validation";
import { createOrder } from "@/server/modules/payments/payment.service";

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const { bookingRef } = await validateBody(req, createOrderSchema);
  const order = createOrder(user, bookingRef);
  return created(order, "Payment order created");
});
