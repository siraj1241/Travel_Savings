import { randomBytes, randomUUID } from "crypto";
import { NotFoundError } from "../errors";
import type { PaginationMeta } from "@/types";

/** ID + reference generators (no external deps). */

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

export function bookingRef(mode: string): string {
  const map: Record<string, string> = { BUS: "TB", TRAIN: "TR", FLIGHT: "TF", RIDE: "TD" };
  const p = map[mode] ?? "TX";
  return `${p}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export function otp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function orderRef(): string {
  return `order_${randomBytes(10).toString("hex")}`;
}

export function hashToken(token: string): string {
  // SHA-256 — one-way storage for refresh tokens / reset tokens.
  const { createHash } = require("crypto") as typeof import("crypto");
  return createHash("sha256").update(token).digest("hex");
}

/** Reusable pagination with a sane maximum page size. */
export function paginate<T>(items: T[], page: number, limit: number): { items: T[]; meta: PaginationMeta } {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const offset = (safePage - 1) * safeLimit;
  const total = items.length;
  const totalPages = Math.max(Math.ceil(total / safeLimit), 1);
  return {
    items: items.slice(offset, offset + safeLimit),
    meta: {
      page: safePage,
      limit: safeLimit,
      offset,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
}

export function requireItem<T>(arr: T[], predicate: (x: T) => boolean, message: string): T {
  const found = arr.find(predicate);
  if (!found) throw new NotFoundError(message);
  return found;
}
