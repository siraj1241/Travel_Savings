import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, ValidationError } from "./errors";
import type { PaginationMeta } from "@/types";

/** Standardized API response envelope. */

export function ok<T>(data: T, message = "Request completed successfully", meta: PaginationMeta | null = null) {
  return NextResponse.json({ success: true, message, data, meta });
}

export function created<T>(data: T, message = "Resource created successfully") {
  return NextResponse.json({ success: true, message, data, meta: null }, { status: 201 });
}

export function paginated<T>(items: T[], meta: PaginationMeta, message = "Request completed successfully") {
  return NextResponse.json({ success: true, message: message, data: items, meta });
}

/**
 * Central error → response translation. Never leaks stack traces or
 * internal error details in production.
 */
export function errorResponse(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        message: "Validation failed",
        errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      { status: 400 },
    );
  }
  if (err instanceof ValidationError) {
    return NextResponse.json(
      { success: false, message: err.message, errors: err.details ?? [] },
      { status: err.status },
    );
  }
  if (err instanceof AppError) {
    return NextResponse.json(
      { success: false, message: err.message, errors: err.details ?? [] },
      { status: err.status },
    );
  }
  console.error("[api] Unhandled error:", err);
  return NextResponse.json(
    { success: false, message: "Something went wrong on our side. Please try again.", errors: [] },
    { status: 500 },
  );
}
