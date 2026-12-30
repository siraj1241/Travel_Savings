import { ensureSeeded } from "@/server/db/seed";
import { NotFoundError } from "@/server/common/errors";
import type { User } from "@/types";

/** Notification service — in-app notifications (email/SMS adapters
 * plug in via env configuration; the store is the delivery record). */

export function list(user: User) {
  const db = ensureSeeded();
  return db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function unreadCount(user: User): number {
  return list(user).filter((n) => !n.read).length;
}

export function markRead(user: User, id: string) {
  const db = ensureSeeded();
  const n = db.notifications.find((x) => x.id === id && x.userId === user.id);
  if (!n) throw new NotFoundError("Notification not found");
  n.read = true;
  return n;
}

export function markAllRead(user: User) {
  const db = ensureSeeded();
  let count = 0;
  for (const n of db.notifications) {
    if (n.userId === user.id && !n.read) {
      n.read = true;
      count++;
    }
  }
  return { updated: count };
}
