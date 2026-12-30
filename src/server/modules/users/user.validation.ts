import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(2, "Name is too short").max(80).optional(),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number").optional(),
  avatarUrl: z.string().max(2_000_000).nullable().optional(),
});

export const savedTravellerSchema = z.object({
  name: z.string().min(2, "Traveller name is required").max(80),
  age: z.coerce.number().int().min(1, "Age is required").max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  idType: z.enum(["AADHAAR", "PASSPORT", "PAN", "DL"]).optional().nullable(),
  idNumber: z.string().max(24).optional().nullable(),
  phone: z.string().regex(/^\+91\d{10}$/).optional().nullable(),
});

export const favouriteSchema = z.object({
  city: z.string().min(2, "City is required").max(60),
  state: z.string().min(2).max(60),
  note: z.string().max(200).optional().nullable(),
});

export const complaintSchema = z.object({
  name: z.string().min(2, "Your name is required").max(80),
  email: z.string().email("Enter a valid email"),
  subject: z.string().min(4, "Add a subject").max(120),
  category: z.enum(["BUS", "TRAIN", "FLIGHT", "RIDE", "PAYMENT", "ACCOUNT", "OTHER"]).default("OTHER"),
  message: z.string().min(20, "Please describe the issue in at least 20 characters").max(2000),
});
