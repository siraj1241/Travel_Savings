import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { requireUser } from "@/server/middlewares/auth";
import { mintDevSignature } from "@/server/modules/payments/payment.service";

/**
 * POST /api/v1/payments/dev-sign — DEV GATEWAY ONLY.
 * Mints the signature the built-in development gateway would return
 * after a successful charge, so the full verification path can be
 * exercised without provider credentials. Refuses to run once
 * PAYMENT_SECRET_KEY (real gateway) is configured — in production the
 * signature comes exclusively from the gateway's SDK/webhook.
 */
export const POST = route(async (req: NextRequest) => {
  await requireUser(req);
  const { orderId, paymentId } = await validateBody(
    req,
    z.object({ orderId: z.string().min(6), paymentId: z.string().min(6) }),
  );
  const signature = mintDevSignature(orderId, paymentId);
  return ok({ orderId, paymentId, signature }, "Development gateway signature minted");
});
