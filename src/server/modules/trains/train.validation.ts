import { z } from "zod";

export const trainSearchSchema = z.object({
  from: z.string().min(2),
  to: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date"),
  class: z.enum(["ALL", "SL", "3A", "2A", "1A", "CC", "2S", "EC"]).default("ALL"),
  passengers: z.coerce.number().int().min(1).max(6).default(1),
  sort: z.enum(["departure", "duration", "price", "ontime"]).default("departure"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const trainBookingSchema = z.object({
  trainId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  classCode: z.string().min(2).max(3),
  passengers: z
    .array(
      z.object({
        name: z.string().min(2, "Passenger name is required"),
        age: z.coerce.number().int().min(1).max(120),
        gender: z.enum(["MALE", "FEMALE", "OTHER"]),
      }),
    )
    .min(1, "Add at least one passenger")
    .max(6),
  contactEmail: z.string().email(),
});
