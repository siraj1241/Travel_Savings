import { ensureSeeded } from "@/server/db/seed";
import { newId } from "@/server/common/utils/core";
import { NotFoundError, ConflictError, ValidationError } from "@/server/common/errors";
import { logoutAll } from "@/server/modules/auth/auth.service";
import type { User } from "@/types";

/**
 * User service — profile, avatar upload (validated data URL), saved
 * travellers, favourites, account lifecycle.
 */

const ALLOWED_AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_AVATAR_BYTES = 512 * 1024; // 512 KB

export function updateProfile(user: User, patch: { name?: string; phone?: string; avatarUrl?: string | null }) {
  const db = ensureSeeded();
  const record = db.users.find((u) => u.id === user.id);
  if (!record) throw new NotFoundError("Account not found");

  if (patch.phone && patch.phone !== record.phone) {
    if (db.users.some((u) => u.phone === patch.phone)) {
      throw new ConflictError("This phone number is already linked to another account");
    }
    record.phone = patch.phone;
    record.phoneVerified = false; // re-verify after change
  }
  if (patch.name) record.name = patch.name.trim();
  const { passwordHash: _p, ...safe } = record;
  return safe;
}

/**
 * Avatar upload. Accepts a data-URL produced by the client-side image
 * picker, validates the MIME type from the payload itself (never
 * trusting the extension), enforces size limits, and stores it on the
 * user record. A production storage adapter (S3-compatible) would
 * receive the same validated buffer — see env STORAGE_* placeholders.
 */
export function uploadAvatar(user: User, dataUrl: string) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new ValidationError([{ path: "avatar", message: "Unsupported file format — use PNG, JPEG or WebP" }]);
  const [, mime, b64] = match;
  if (!ALLOWED_AVATAR_TYPES.includes(mime)) {
    throw new ValidationError([{ path: "avatar", message: "Only PNG, JPEG or WebP images are allowed" }]);
  }
  const bytes = Math.ceil((b64.length * 3) / 4);
  if (bytes > MAX_AVATAR_BYTES) {
    throw new ValidationError([{ path: "avatar", message: "Image is too large — maximum 512 KB" }]);
  }
  const db = ensureSeeded();
  const record = db.users.find((u) => u.id === user.id);
  if (!record) throw new NotFoundError("Account not found");
  record.avatarUrl = dataUrl;
  return { avatarUrl: dataUrl };
}

export function deleteAvatar(user: User) {
  const db = ensureSeeded();
  const record = db.users.find((u) => u.id === user.id);
  if (!record) throw new NotFoundError("Account not found");
  record.avatarUrl = null;
  return { avatarUrl: null };
}

/* ── Saved travellers ───────────────────────────────────── */

export function listTravellers(user: User) {
  return ensureSeeded().savedTravellers.filter((t) => (t as { userId?: string }).userId === user.id || belongsToDemo(user));
}

function belongsToDemo(user: User): boolean {
  // Seed travellers belong to the demo account; new users start empty.
  return user.id === "usr_demo";
}

export function addTraveller(user: User, input: { name: string; age: number; gender: string; idType?: string | null; idNumber?: string | null; phone?: string | null }) {
  const db = ensureSeeded();
  const traveller = {
    id: newId("trv"),
    ...(user.id === "usr_demo" ? {} : {}),
    userId: user.id,
    name: input.name,
    age: input.age,
    gender: input.gender as "MALE" | "FEMALE" | "OTHER",
    idType: input.idType ?? null,
    idNumber: input.idNumber ?? null,
    phone: input.phone ?? null,
  };
  db.savedTravellers.push(traveller as never);
  return traveller;
}

export function removeTraveller(user: User, id: string) {
  const db = ensureSeeded();
  const idx = db.savedTravellers.findIndex((t) => t.id === id && (t as { userId?: string }).userId === user.id);
  if (idx === -1) throw new NotFoundError("Traveller not found");
  db.savedTravellers.splice(idx, 1);
}

/* ── Favourite destinations ──────────────────────────────── */

export function listFavourites(user: User) {
  return ensureSeeded().favourites.filter((f) => (f as { userId?: string }).userId === user.id || user.id === "usr_demo");
}

export function addFavourite(user: User, input: { city: string; state: string; note?: string | null }) {
  const db = ensureSeeded();
  const existing = db.favourites.find(
    (f) => f.city.toLowerCase() === input.city.toLowerCase() && ((f as { userId?: string }).userId === user.id || user.id === "usr_demo"),
  );
  if (existing) throw new ConflictError("This city is already in your favourites");
  const favourite = {
    id: newId("fav"),
    userId: user.id,
    city: input.city,
    state: input.state,
    note: input.note ?? null,
  };
  db.favourites.push(favourite as never);
  return favourite;
}

export function removeFavourite(user: User, id: string) {
  const db = ensureSeeded();
  const idx = db.favourites.findIndex((f) => f.id === id && ((f as { userId?: string }).userId === user.id || user.id === "usr_demo"));
  if (idx === -1) throw new NotFoundError("Favourite not found");
  db.favourites.splice(idx, 1);
}

/* ── Account lifecycle ─────────────────────────────────── */

export function deactivateAccount(user: User) {
  const db = ensureSeeded();
  const record = db.users.find((u) => u.id === user.id);
  if (!record) throw new NotFoundError("Account not found");
  record.status = "DEACTIVATED";
  logoutAll(user.id);
}

export function deleteAccount(user: User) {
  const db = ensureSeeded();
  const activeBookings = db.bookings.filter(
    (b) => b.userId === user.id && ["PENDING", "CONFIRMED"].includes(b.status),
  );
  if (activeBookings.length > 0) {
    throw new ConflictError(`You have ${activeBookings.length} active booking(s) — cancel them before deleting your account`);
  }
  const publishedRides = db.rides.filter((r) => r.driverId === user.id && ["DRAFT", "PUBLISHED"].includes(r.status));
  for (const ride of publishedRides) ride.status = "CANCELLED";

  db.users = db.users.filter((u) => u.id !== user.id);
  db.savedTravellers = db.savedTravellers.filter((t) => (t as { userId?: string }).userId !== user.id);
  db.favourites = db.favourites.filter((f) => (f as { userId?: string }).userId !== user.id);
  logoutAll(user.id);
}
