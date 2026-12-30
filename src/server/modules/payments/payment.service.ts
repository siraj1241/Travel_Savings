import { createHmac, timingSafeEqual } from "crypto";
import { env, capabilities } from "@/server/config/env";
import { ensureSeeded } from "@/server/db/seed";
import type { Db } from "@/server/db/store";
import { newId, orderRef } from "@/server/common/utils/core";
import { NotFoundError, ForbiddenError, ConflictError, ValidationError, ExternalServiceError } from "@/server/common/errors";
import * as bookingService from "@/server/modules/bookings/booking.service";
import type { User } from "@/types";

/**
 * Payment service. The gateway is abstracted exactly like a
 * Razorpay/Stripe integration: orders are created server-side, the
 * amount is ALWAYS taken from the booking record (never the client),
 * and every success claim is verified through an HMAC signature over
 * gateway identifiers. When PAYMENT_SECRET_KEY is configured the real
 * gateway's webhook secret is used; without it, the built-in dev
 * gateway signs with the dev secret so the full verification path is
 * still exercised end-to-end.
 */

const GATEWAY_SECRET = env.PAYMENT_SECRET_KEY || "dev-gateway-secret";
const GATEWAY_NAME = capabilities.payments ? "configured-gateway" : "dev-gateway";

export function gatewaySign(orderId: string, paymentId: string): string {
  return createHmac("sha256", GATEWAY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Dev-gateway only: mint the signature a real gateway would send back. */
export function mintDevSignature(orderId: string, paymentId: string): string {
  if (capabilities.payments) {
    throw new ExternalServiceError("A real gateway is configured — signatures must come from the provider");
  }
  return gatewaySign(orderId, paymentId);
}

export function createOrder(user: User, bookingRef: string) {
  const db = ensureSeeded();
  const booking = bookingService.getBooking(user, bookingRef);
  if (booking.paymentStatus === "PAID") throw new ConflictError("This booking is already paid");
  if (booking.status !== "PENDING") throw new ConflictError(`Booking is ${booking.status} — no payment due`);

  const payment = db.payments.find((p) => p.bookingRef === bookingRef && p.status === "PENDING");
  if (!payment) throw new NotFoundError("No pending payment for this booking");

  payment.orderRef = orderRef();
  return {
    orderId: payment.orderRef,
    amount: booking.amount, // authoritative amount from the booking record
    currency: "INR",
    gateway: GATEWAY_NAME,
    expiresInMinutes: 15,
    keyless: true, // gateway public key not required for this flow
  };
}

export function verifyPayment(
  user: User,
  input: { bookingRef: string; orderId: string; paymentId: string; signature: string },
) {
  const db = ensureSeeded();
  const booking = bookingService.getBooking(user, input.bookingRef);

  const payment = db.payments.find((p) => p.bookingRef === input.bookingRef && p.orderRef === input.orderId);
  if (!payment) throw new NotFoundError("Unknown order for this booking");
  if (payment.status === "PAID") return { payment, booking, alreadyProcessed: true };
  if (booking.amount !== payment.amount) {
    // Amount tampering guard — client amounts are never trusted.
    throw new ValidationError([{ path: "amount", message: "Payment amount mismatch" }]);
  }

  const expected = gatewaySign(input.orderId, input.paymentId);
  if (!safeEqual(expected, input.signature)) {
    payment.status = "FAILED";
    throw new ForbiddenError("Payment verification failed — signature invalid");
  }

  payment.status = "PAID";
  payment.method = "GATEWAY";
  payment.id = input.paymentId.startsWith("pay_") ? input.paymentId : input.paymentId;
  bookingService.confirmBooking(db, booking);
  return { payment, booking, alreadyProcessed: false };
}

/**
 * Webhook processing — idempotent by (bookingRef, paymentId). Signature
 * is verified against PAYMENT_WEBHOOK_SECRET when configured.
 */
export function processWebhook(
  db: Db,
  input: { event: string; orderId: string; paymentId: string; bookingRef: string; status: "PAID" | "FAILED"; signature: string },
) {
  const secret = env.PAYMENT_WEBHOOK_SECRET || GATEWAY_SECRET;
  const expected = createHmac("sha256", secret).update(`${input.event}|${input.orderId}|${input.paymentId}`).digest("hex");
  if (!safeEqual(expected, input.signature)) {
    throw new ForbiddenError("Webhook signature verification failed");
  }

  const dedupeKey = `${input.bookingRef}::${input.paymentId}::${input.event}`;
  if (db.processedWebhooks.has(dedupeKey)) {
    return { processed: false, reason: "duplicate" };
  }
  db.processedWebhooks.add(dedupeKey);

  const booking = db.bookings.find((b) => b.ref === input.bookingRef);
  if (!booking) return { processed: false, reason: "unknown-booking" };

  const payment = db.payments.find((p) => p.bookingRef === input.bookingRef && p.orderRef === input.orderId);
  if (!payment) return { processed: false, reason: "unknown-order" };

  if (input.status === "PAID" && payment.status !== "PAID") {
    payment.status = "PAID";
    bookingService.confirmBooking(db, booking);
  } else if (input.status === "FAILED" && payment.status === "PENDING") {
    payment.status = "FAILED";
  }
  return { processed: true };
}

export function paymentHistory(user: User, page: number, limit: number) {
  const db = ensureSeeded();
  const items = db.payments
    .filter((p) => {
      const b = db.bookings.find((x) => x.ref === p.bookingRef);
      return b?.userId === user.id;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit).map((p) => ({
      ...p,
      booking: db.bookings.find((b) => b.ref === p.bookingRef),
    })),
    total: items.length,
  };
}

export function refundHistory(user: User) {
  const db = ensureSeeded();
  return db.refunds
    .filter((r) => {
      const b = db.bookings.find((x) => x.ref === r.bookingRef);
      return b?.userId === user.id;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export { newId };
