import { z } from "zod";

/**
 * Centralized, fail-fast environment validation.
 * Secrets must come from env vars — never from source code.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  BACKEND_URL: z.string().url().optional(),

  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),

  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),

  JWT_ACCESS_SECRET: z
    .string()
    .min(16, "JWT_ACCESS_SECRET must be at least 16 characters")
    .default("dev-access-secret-change-me"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, "JWT_REFRESH_SECRET must be at least 16 characters")
    .default("dev-refresh-secret-change-me"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("1h"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_BASE_URL: z.string().url().optional(),

  PAYMENT_SECRET_KEY: z.string().optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),

  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.coerce.number().optional(),
  EMAIL_USERNAME: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),

  SMS_API_KEY: z.string().optional(),

  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_REGION: z.string().optional(),

  MAPS_API_KEY: z.string().optional(),

  SEED_ADMIN_EMAIL: z.string().email().default("admin@travelsaver.dev"),
  SEED_ADMIN_PASSWORD: z.string().default("Admin@12345"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Fail safely at startup with a readable, non-secret-leaking message.
  console.error("[env] Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration — check the variables listed above");
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";

/** Providers that are considered configured only when their env vars are present. */
export const capabilities = {
  email: Boolean(env.EMAIL_HOST && env.EMAIL_USERNAME),
  sms: Boolean(env.SMS_API_KEY),
  ai: Boolean(env.AI_API_KEY && env.AI_BASE_URL),
  payments: Boolean(env.PAYMENT_SECRET_KEY),
  redis: Boolean(env.REDIS_URL),
  database: Boolean(env.DATABASE_URL),
  supabase: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
};
