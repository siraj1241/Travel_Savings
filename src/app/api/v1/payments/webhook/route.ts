import type { NextRequest } from "next/server";
import { route, validateBody } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { webhookSchema } from "@/server/modules/payments/payment.validation";
import { processWebhook } from "@/server/modules/payments/payment.service";
import { ensureSeeded } from "@/server/db/seed";

/**
 * POST /api/v1/payments/webhook — gateway webhook with idempotent,
 * signature-verified processing. Public (signature is the auth).
 */
export const POST = route(async (req: NextRequest) => {
  const body = await validateBody(req, webhookSchema);
  const db = ensureSeeded();
  const result = processWebhook(db, {
    event: body.event,
    orderId: body.payload.orderId,
    paymentId: body.payload.paymentId,
    bookingRef: body.payload.bookingRef,
    status: body.payload.status,
    signature: body.signature,
  });
  return ok(result, result.processed ? "Webhook processed" : "Webhook acknowledged");
});
