import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { verifyPaymentSchema } from "@/server/modules/payments/payment.validation";
import { verifyPayment } from "@/server/modules/payments/payment.service";

/**
 * POST /api/v1/payments/verify — verify a gateway payment against the
 * authoritative booking amount + HMAC signature, then confirm.
 */
export const POST = route(async (req: NextRequest) => {
  const user = await requireUser(req);
  const input = await validateBody(req, verifyPaymentSchema);
  const { payment, booking, alreadyProcessed } = verifyPayment(user, input);
  return ok(
    { payment, booking },
    alreadyProcessed ? "Payment was already processed" : "Payment verified — booking confirmed 🎉",
  );
});
