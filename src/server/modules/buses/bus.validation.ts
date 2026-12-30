import { z } from "zod";

export const busSearchSchema = z.object({
  from: z.string().min(2),
  to: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date"),
  passengers: z.coerce.number().int().min(1).max(6).default(1),
  sort: z.enum(["departure", "price", "duration", "rating"]).default("departure"),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  timeSlot: z.enum(["morning", "afternoon", "evening", "night"]).optional(),
  busClass: z.enum(["SEATER", "SLEEPER", "SEMI_SLEEPER", "AC", "NON_AC"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const busSeatSchema = z.object({
  scheduleId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const busBookingSchema = z.object({
  scheduleId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  seatIds: z.array(z.string().min(1)).min(1, "Select at least one seat").max(6),
  boardingPoint: z.string().min(2),
  droppingPoint: z.string().min(2),
  passengerName: z.string().min(2),
  passengerAge: z.coerce.number().int().min(1).max(120),
  passengerPhone: z.string().regex(/^\+91\d{10}$/, "Enter a valid Indian mobile number"),
  contactEmail: z.string().email(),
});
