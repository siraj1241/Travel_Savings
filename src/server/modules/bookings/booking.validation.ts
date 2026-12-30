import { z } from "zod";

export const myBookingsSchema = z.object({
  mode: z.enum(["ALL", "BUS", "TRAIN", "FLIGHT", "RIDE"]).default("ALL"),
  status: z.enum(["ALL", "PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED"]).default("ALL"),
  q: z.string().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const cancelBookingSchema = z.object({
  reason: z.string().max(300).optional(),
});
