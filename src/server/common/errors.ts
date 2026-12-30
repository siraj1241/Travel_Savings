/**
 * Centralized application error hierarchy.
 * Every error carries an HTTP status and a public-safe message —
 * stack traces and internal details never leak to responses.
 */

export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(details: unknown) {
    super(400, "VALIDATION_ERROR", "Validation failed", details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "You need to sign in to continue") {
    super(401, "UNAUTHORIZED", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(403, "FORBIDDEN", message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "The request conflicts with the current state") {
    super(409, "CONFLICT", message);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests — please slow down") {
    super(429, "RATE_LIMITED", message);
  }
}

export class ExternalServiceError extends AppError {
  constructor(message = "An upstream service is temporarily unavailable") {
    super(502, "EXTERNAL_SERVICE_ERROR", message);
  }
}
