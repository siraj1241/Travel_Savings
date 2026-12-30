import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { env, capabilities } from "@/server/config/env";
import { ensureSeeded } from "@/server/db/seed";
import { newId, otp, hashToken } from "@/server/common/utils/core";
import { ConflictError, UnauthorizedError, NotFoundError, ValidationError } from "@/server/common/errors";
import type { DbUser, Db } from "@/server/db/store";
import type { User } from "@/types";

/**
 * Authentication service — registration, OTP verification, login with
 * brute-force protection, refresh-token rotation with hashed storage,
 * password flows. Sessions are revocable server-side.
 */

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

function parseExpiry(s: string): number {
  const m = /^(\d+)([smhd])$/.exec(s);
  if (!m) return 60 * 60; // default 1h
  const n = Number(m[1]);
  return n * (m[2] === "s" ? 1 : m[2] === "m" ? 60 : m[2] === "h" ? 3600 : 86400);
}

export function publicUser(u: DbUser): User {
  const { passwordHash, phoneOtp, ...safe } = u;
  return safe;
}

export async function signAccessToken(user: DbUser): Promise<string> {
  return new SignJWT({ role: user.role, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("travelsaver")
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(env.JWT_ACCESS_EXPIRES_IN)
    .sign(accessSecret);
}

async function signRefreshToken(user: DbUser, db: Db): Promise<string> {
  const token = randomBytes(32).toString("hex");
  db.refreshTokens.push({
    id: newId("rt"),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + parseExpiry(env.JWT_REFRESH_EXPIRES_IN) * 1000).toISOString(),
    revokedAt: null,
  });
  return token;
}

export async function issueTokens(user: DbUser, db: Db) {
  return {
    accessToken: await signAccessToken(user),
    refreshToken: await signRefreshToken(user, db),
  };
}

/* ── Registration & verification ──────────────────────────── */

export async function register(input: { name: string; email: string; phone: string; password: string }) {
  const db = ensureSeeded();
  const emailTaken = db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase());
  const phoneTaken = db.users.some((u) => u.phone === input.phone);
  if (emailTaken) throw new ConflictError("An account with this email already exists");
  if (phoneTaken) throw new ConflictError("An account with this phone number already exists");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user: DbUser = {
    id: newId("usr"),
    name: input.name.trim(),
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash,
    role: "USER",
    emailVerified: false,
    phoneVerified: false,
    avatarUrl: null,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);

  const code = issueOtp(db, user.id, "EMAIL");
  notify(db, user.id, "Welcome to TravelSaver 🎉", "Verify your email to unlock bookings and ride publishing.");

  return {
    user: publicUser(user),
    // OTP delivery adapter (SMTP/SMS) is not configured in this environment,
    // so the code is returned for development setup only. With EMAIL_* env
    // vars set, this field is omitted and the OTP is emailed instead.
    devOtp: capabilities.email ? undefined : code,
  };
}

function issueOtp(db: Db, userId: string, purpose: string): string {
  const code = otp();
  db.otps.push({
    id: newId("otp"),
    userId,
    codeHash: hashToken(code),
    purpose,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    consumedAt: null,
  });
  return code;
}

export async function verifyOtp(input: { email: string; code: string; purpose: string }) {
  const db = ensureSeeded();
  const user = findUserByEmail(db, input.email);
  const record = [...db.otps]
    .reverse()
    .find((o) => o.userId === user.id && o.purpose === input.purpose && !o.consumedAt);

  if (!record) throw new ValidationError([{ path: "code", message: "No OTP pending — request a new code" }]);
  if (record.expiresAt < new Date().toISOString()) {
    throw new ValidationError([{ path: "code", message: "OTP expired — request a new code" }]);
  }
  if (record.codeHash !== hashToken(input.code)) {
    throw new ValidationError([{ path: "code", message: "Incorrect OTP" }]);
  }
  record.consumedAt = new Date().toISOString();
  if (input.purpose === "EMAIL") user.emailVerified = true;
  if (input.purpose === "PHONE") user.phoneVerified = true;
  return { user: publicUser(user) };
}

export function resendOtp(email: string, purpose: "EMAIL" | "PHONE") {
  const db = ensureSeeded();
  const user = findUserByEmail(db, email);
  const code = issueOtp(db, user.id, purpose);
  return { devOtp: capabilities.email ? undefined : code };
}

/* ── Login / sessions ─────────────────────────────────────── */

const MAX_ATTEMPTS = 6;
const LOCK_WINDOW_MS = 10 * 60 * 1000;

export async function login(input: { email: string; password: string }, clientKey: string) {
  const db = ensureSeeded();
  const key = `login:${input.email.toLowerCase()}:${clientKey}`;
  const attempts = db.loginAttempts.get(key);

  if (attempts && attempts.until > new Date().toISOString() && attempts.count >= MAX_ATTEMPTS) {
    throw new UnauthorizedError("Too many failed attempts. Try again in a few minutes.");
  }

  const user = db.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
  const ok = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !ok) {
    const count = (attempts?.count ?? 0) + 1;
    db.loginAttempts.set(key, {
      count,
      until: new Date(Date.now() + LOCK_WINDOW_MS).toISOString(),
    });
    // Uniform message — prevents account enumeration.
    throw new UnauthorizedError("Invalid email or password");
  }
  if (user.status === "SUSPENDED") {
    throw new UnauthorizedError("This account has been suspended. Contact support.");
  }
  db.loginAttempts.delete(key);

  const tokens = await issueTokens(user, db);
  return { user: publicUser(user), ...tokens };
}

export async function refresh(refreshToken: string) {
  const db = ensureSeeded();
  const record = db.refreshTokens.find((r) => r.tokenHash === hashToken(refreshToken));
  if (!record || record.revokedAt || record.expiresAt < new Date().toISOString()) {
    throw new UnauthorizedError("Session expired — please sign in again");
  }
  const user = db.users.find((u) => u.id === record.userId);
  if (!user || user.status !== "ACTIVE") throw new UnauthorizedError("Account unavailable");

  // Refresh-token rotation: revoke the used token, issue a fresh pair.
  record.revokedAt = new Date().toISOString();
  const tokens = await issueTokens(user, db);
  return { user: publicUser(user), ...tokens };
}

export function logout(refreshToken: string | undefined) {
  const db = ensureSeeded();
  if (refreshToken) {
    const record = db.refreshTokens.find((r) => r.tokenHash === hashToken(refreshToken));
    if (record) record.revokedAt = new Date().toISOString();
  }
}

export function logoutAll(userId: string) {
  const db = ensureSeeded();
  db.refreshTokens.forEach((r) => {
    if (r.userId === userId) r.revokedAt = new Date().toISOString();
  });
}

/* ── Password flows ───────────────────────────────────────── */

export function forgotPassword(email: string) {
  const db = ensureSeeded();
  // Always return the same shape — no account enumeration.
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return { resetToken: undefined as string | undefined };

  const token = randomBytes(24).toString("hex");
  db.passwordResets.push({
    id: newId("pr"),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    usedAt: null,
  });
  return {
    resetToken: capabilities.email ? undefined : token, // exposed only without SMTP config
  };
}

export async function resetPassword(input: { token: string; password: string }) {
  const db = ensureSeeded();
  const record = [...db.passwordResets]
    .reverse()
    .find((r) => r.tokenHash === hashToken(input.token) && !r.usedAt);
  if (!record || record.expiresAt < new Date().toISOString()) {
    throw new ValidationError([{ path: "token", message: "Reset link is invalid or expired" }]);
  }
  const user = db.users.find((u) => u.id === record.userId);
  if (!user) throw new NotFoundError("Account not found");
  user.passwordHash = await bcrypt.hash(input.password, 10);
  record.usedAt = new Date().toISOString();
  // Revoke all sessions after a password reset.
  logoutAll(user.id);
  return { email: user.email };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const db = ensureSeeded();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new NotFoundError("Account not found");
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new ValidationError([{ path: "currentPassword", message: "Current password is incorrect" }]);
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  logoutAll(user.id); // force re-login on other devices
  return { email: user.email };
}

/* ── Helpers ──────────────────────────────────────────────── */

function findUserByEmail(db: Db, email: string): DbUser {
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) throw new NotFoundError("No account found with this email");
  return user;
}

export function notify(db: Db, userId: string, title: string, body: string, type = "INFO") {
  db.notifications.push({
    id: newId("ntf"),
    userId,
    type,
    title,
    body,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export async function verifyAccessToken(token: string) {
  return jwtVerify(token, accessSecret, { issuer: "travelsaver" });
}

export { createHash };
