import { z } from "zod";

export const createOrderSchema = z.object({
  bookingRef: z.string().regex(/^(TB|TR|TF|TD)-[A-F0-9]{8}$/, "Invalid booking reference"),
});

export const verifyPaymentSchema = z.object({
  bookingRef: z.string().regex(/^(TB|TR|TF|TD)-[A-F0-9]{8}$/),
  orderId: z.string().min(6),
  paymentId: z.string().min(6),
  /** Gateway-style signature over `orderId|paymentId` — verified server-side. */
  signature: z.string().min(16),
});

export const webhookSchema = z.object({
  event: z.string(),
  payload: z.object({
    orderId: z.string(),
    paymentId: z.string(),
    bookingRef: z.string(),
    status: z.enum(["PAID", "FAILED"]),
  }),
  signature: z.string().min(16),
});
