import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { env } from "@/server/config/env";
import { UnauthorizedError, ForbiddenError } from "@/server/common/errors";
import { ensureSeeded } from "@/server/db/seed";
import { ADMIN_ROLES, type Role, type User } from "@/types";

/**
 * Authentication & authorization middleware. Access tokens are signed
 * JWTs carried in HttpOnly cookies; roles/permissions are enforced
 * server-side at the API layer — the frontend role checks are cosmetic.
 */

export interface AuthContext {
  user: User;
}

export function getAuthSecret(): Uint8Array {
  return new TextEncoder().encode(env.JWT_ACCESS_SECRET);
}

export async function getCurrentUser(req: NextRequest): Promise<User | null> {
  const token = req.cookies.get("ts_access")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), { issuer: "travelsaver" });
    const db = ensureSeeded();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user || user.status !== "ACTIVE") return null;
    const { passwordHash: _hash, ...safe } = user;
    return safe;
  } catch {
    return null;
  }
}

/** Require an authenticated session (throws 401). */
export async function requireUser(req: NextRequest): Promise<User> {
  const user = await getCurrentUser(req);
  if (!user) throw new UnauthorizedError("Your session has expired — please sign in again");
  return user;
}

/** Require an authenticated session with one of the given roles (throws 401/403). */
export async function requireRoles(req: NextRequest, roles: Role[]): Promise<User> {
  const user = await requireUser(req);
  if (!roles.includes(user.role)) {
    throw new ForbiddenError("You do not have permission to access this resource");
  }
  return user;
}

/** Require any admin-level role. */
export async function requireAdmin(req: NextRequest): Promise<User> {
  return requireRoles(req, ADMIN_ROLES);
}

/** Permission map — enforced in services for fine-grained admin operations. */
export const PERMISSIONS: Record<Role, string[]> = {
  USER: [],
  SUPER_ADMIN: ["*"],
  ADMIN: [
    "users.read",
    "users.write",
    "rides.read",
    "rides.write",
    "bookings.read",
    "bookings.write",
    "payments.read",
    "reviews.read",
    "reviews.write",
    "complaints.read",
    "complaints.write",
    "reports.read",
    "chat.read",
  ],
  OPERATIONS: ["rides.read", "rides.write", "bookings.read", "bookings.write", "complaints.read", "complaints.write", "reports.read"],
  SUPPORT: ["users.read", "bookings.read", "complaints.read", "complaints.write", "chat.read"],
  FINANCE: ["payments.read", "payments.write", "bookings.read", "reports.read"],
};

export function requirePermission(user: User, permission: string): void {
  const grants = PERMISSIONS[user.role] ?? [];
  if (!grants.includes("*") && !grants.includes(permission)) {
    throw new ForbiddenError(`Missing permission: ${permission}`);
  }
}
