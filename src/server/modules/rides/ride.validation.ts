import { z } from "zod";

/** Ride schemas — the publish wizard validates each step with these. */

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)");

export const rideRouteSchema = z.object({
  from: z.string().min(2, "Starting location is required"),
  to: z.string().min(2, "Destination is required"),
  stops: z
    .array(
      z.object({
        name: z.string().min(2),
        kind: z.enum(["START", "PICKUP", "STOP", "DROP", "END"]),
        minutesFromStart: z.coerce.number().int().min(0).max(1200),
      }),
    )
    .max(10)
    .default([]),
});

export const rideTravelSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a travel date"),
  departureTime: hhmm,
  arrivalTime: hhmm,
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  distanceKm: z.coerce.number().int().min(1).max(3000),
  vehicle: z.object({
    make: z.string().min(2, "Vehicle make is required"),
    model: z.string().min(1, "Vehicle model is required"),
    color: z.string().min(2),
    plate: z.string().min(4, "Plate number is required"),
    type: z.enum(["Hatchback", "Sedan", "SUV", "MUV", "Luxury"]),
    ac: z.boolean().default(true),
  }),
});

export const rideSeatSchema = z.object({
  seatsTotal: z.coerce.number().int().min(1, "At least 1 seat").max(6, "Maximum 6 seats"),
  pricePerSeat: z.coerce.number().int().min(50, "Minimum ₹50 per seat").max(10000),
  maxBackpacksPerSeat: z.coerce.number().int().min(0).max(5).default(2),
});

export const ridePrefsSchema = z.object({
  smoking: z.boolean().default(false),
  pets: z.boolean().default(false),
  music: z.boolean().default(true),
  chatty: z.enum(["QUIET", "NORMAL", "CHATTY"]).default("NORMAL"),
  luggage: z.enum(["SMALL", "MEDIUM", "LARGE"]).default("SMALL"),
  instantBooking: z.boolean().default(true),
  additionalInstructions: z.string().max(500).optional().nullable(),
});

export const publishRideSchema = z.object({
  from: z.string().min(2, "Starting location is required"),
  to: z.string().min(2, "Destination is required"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a travel date"),
  departureTime: hhmm,
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  distanceKm: z.coerce.number().int().min(1).max(3000),
  seatsTotal: z.coerce.number().int().min(1).max(6),
  pricePerSeat: z.coerce.number().int().min(50).max(10000),
  stops: rideRouteSchema.shape.stops,
  vehicle: rideTravelSchema.shape.vehicle,
  preferences: ridePrefsSchema.extend({
    maxBackpacksPerSeat: z.coerce.number().int().min(0).max(5).default(2),
  }),
});

export const updateRideSchema = publishRideSchema.partial();

export const rideSearchSchema = z.object({
  from: z.string().min(2),
  to: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date"),
  seats: z.coerce.number().int().min(1).max(6).default(1),
  sort: z.enum(["price", "departure", "rating", "duration"]).default("price"),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().optional(),
  timeSlot: z.enum(["any", "morning", "afternoon", "evening", "night"]).default("any"),
  minRating: z.coerce.number().min(0).max(5).optional(),
  instantOnly: z.enum(["true", "false"]).default("false"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const bookRideSchema = z.object({
  rideId: z.string().min(3),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  seats: z.coerce.number().int().min(1, "Book at least one seat").max(6),
  pickupPoint: z.string().min(2, "Choose a pickup point"),
  dropPoint: z.string().min(2, "Choose a drop point"),
  message: z.string().max(500).optional().nullable(),
});

export const rideMessageSchema = z.object({
  text: z.string().min(1, "Type a message").max(1000),
});

export const reviewSchema = z.object({
  rideId: z.string().min(3),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(600).optional(),
});

export const bookingActionSchema = z.object({
  action: z.enum(["accept", "reject"]),
});
