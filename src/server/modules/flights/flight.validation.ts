import { z } from "zod";

export const flightSearchSchema = z.object({
  from: z.string().min(2),
  to: z.string().min(2),
  departDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid departure date"),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  trip: z.enum(["oneway", "roundtrip"]).default("oneway"),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]).default("ECONOMY"),
  passengers: z.coerce.number().int().min(1).max(6).default(1),
  sort: z.enum(["departure", "price", "duration", "arrival"]).default("price"),
  maxPrice: z.coerce.number().int().min(0).optional(),
  stops: z.enum(["all", "nonstop", "one"]).default("all"),
  airline: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const flightSeatSchema = z.object({
  flightId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]).default("ECONOMY"),
});

export const flightBookingSchema = z.object({
  flightId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]).default("ECONOMY"),
  seatNumbers: z.array(z.string().min(1)).max(6).default([]),
  passengers: z
    .array(
      z.object({
        name: z.string().min(2, "Passenger name is required"),
        age: z.coerce.number().int().min(1).max(120),
        gender: z.enum(["MALE", "FEMALE", "OTHER"]),
        idType: z.enum(["AADHAAR", "PASSPORT", "PAN"]).optional(),
        idNumber: z.string().optional(),
      }),
    )
    .min(1, "Add at least one passenger")
    .max(6),
  contactEmail: z.string().email(),
});
