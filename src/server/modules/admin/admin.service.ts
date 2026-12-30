import { ensureSeeded } from "@/server/db/seed";
import type { Db } from "@/server/db/store";
import { newId, paginate } from "@/server/common/utils/core";
import { NotFoundError, ConflictError, ForbiddenError } from "@/server/common/errors";
import { requirePermission } from "@/server/middlewares/auth";
import { logoutAll } from "@/server/modules/auth/auth.service";
import type { User } from "@/types";

/**
 * Admin service — analytics, user/booking/payment/refund/review/complaint
 * management and audit logging. Every operation checks the acting
 * admin's permission server-side (frontend role checks are cosmetic).
 */

function audit(db: Db, actor: User, action: string, detail: string) {
  db.auditLogs.unshift({
    id: newId("aud"),
    actorId: actor.id,
    action,
    detail,
    at: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) db.auditLogs.length = 500;
}

/* ── Analytics ───────────────────────────────────────────── */

export function analytics(actor: User) {
  requirePermission(actor, "reports.read");
  const db = ensureSeeded();
  const paidBookings = db.bookings.filter((b) => b.paymentStatus === "PAID");
  const refunds = db.refunds.filter((r) => r.status === "PROCESSED");
  const byMode: Record<string, { bookings: number; revenue: number }> = {};
  for (const b of paidBookings) {
    byMode[b.mode] ??= { bookings: 0, revenue: 0 };
    byMode[b.mode].bookings += 1;
    byMode[b.mode].revenue += b.amount;
  }
  // 6-month revenue trend from booking dates.
  const months: { label: string; revenue: number; bookings: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("en-IN", { month: "short" });
    const monthBookings = paidBookings.filter((b) => {
      const bd = new Date(b.createdAt);
      return bd.getMonth() === d.getMonth() && bd.getFullYear() === d.getFullYear();
    });
    months.push({
      label,
      revenue: monthBookings.reduce((s, b) => s + b.amount, 0),
      bookings: monthBookings.length,
    });
  }
  return {
    totals: {
      totalUsers: db.users.filter((u) => u.role === "USER").length,
      totalBookings: db.bookings.length,
      totalRevenue: paidBookings.reduce((s, b) => s + b.amount, 0),
      activeRides: db.rides.filter((r) => r.status === "PUBLISHED").length + db.rideTemplates.length,
      pendingBookings: db.bookings.filter((b) => b.status === "PENDING").length,
      refundTotal: refunds.reduce((s, r) => s + r.amount, 0),
      openComplaints: db.complaints.filter((c) => c.status !== "RESOLVED").length,
      chatMessages: db.chatMessages.length,
    },
    byMode,
    months,
  };
}

/* ── User management ─────────────────────────────────────── */

export function listUsers(actor: User, q: { q?: string; status?: string; role?: string; page: number; limit: number }) {
  requirePermission(actor, "users.read");
  const db = ensureSeeded();
  let users = db.users.map((u) => {
    const { passwordHash, ...safe } = u;
    const bookings = db.bookings.filter((b) => b.userId === u.id);
    return {
      ...safe,
      bookingCount: bookings.length,
      totalSpent: bookings.filter((b) => b.paymentStatus === "PAID").reduce((s, b) => s + b.amount, 0),
    };
  });
  if (q.q) {
    const term = q.q.toLowerCase();
    users = users.filter((u) => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || u.phone.includes(term));
  }
  if (q.status && q.status !== "ALL") users = users.filter((u) => u.status === q.status);
  if (q.role && q.role !== "ALL") users = users.filter((u) => u.role === q.role);
  return paginate(users, q.page, q.limit);
}

export function userDetail(actor: User, id: string) {
  requirePermission(actor, "users.read");
  const db = ensureSeeded();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new NotFoundError("User not found");
  const { passwordHash, ...safe } = user;
  return {
    user: safe,
    bookings: db.bookings.filter((b) => b.userId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    publishedRides: db.rides.filter((r) => r.driverId === id),
  };
}

export function setUserStatus(actor: User, id: string, status: "ACTIVE" | "SUSPENDED") {
  requirePermission(actor, "users.write");
  const db = ensureSeeded();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new NotFoundError("User not found");
  if (user.id === actor.id) throw new ForbiddenError("You cannot suspend your own account");
  if (user.role === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Only a super admin can modify another super admin");
  }
  user.status = status;
  if (status === "SUSPENDED") logoutAll(user.id);
  audit(db, actor, "USER_STATUS_CHANGE", `${user.email} → ${status}`);
  const { passwordHash, ...safe } = user;
  return safe;
}

export function setUserRole(actor: User, id: string, role: User["role"]) {
  if (actor.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Only a super admin can change roles");
  }
  const db = ensureSeeded();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new NotFoundError("User not found");
  if (user.id === actor.id) throw new ForbiddenError("You cannot change your own role");
  user.role = role;
  audit(db, actor, "USER_ROLE_CHANGE", `${user.email} → ${role}`);
  const { passwordHash, ...safe } = user;
  return safe;
}

/* ── Bookings / payments / refunds ───────────────────────── */

export function listBookings(actor: User, q: { mode?: string; status?: string; q?: string; page: number; limit: number }) {
  requirePermission(actor, "bookings.read");
  const db = ensureSeeded();
  let bookings = db.bookings.map((b) => ({
    ...b,
    userEmail: db.users.find((u) => u.id === b.userId)?.email ?? "—",
    userName: db.users.find((u) => u.id === b.userId)?.name ?? "—",
  }));
  if (q.mode && q.mode !== "ALL") bookings = bookings.filter((b) => b.mode === q.mode);
  if (q.status && q.status !== "ALL") bookings = bookings.filter((b) => b.status === q.status);
  if (q.q) {
    const term = q.q.toLowerCase();
    bookings = bookings.filter((b) => b.ref.toLowerCase().includes(term) || b.userEmail.toLowerCase().includes(term));
  }
  return paginate(bookings, q.page, q.limit);
}

export function listPayments(actor: User, q: { status?: string; page: number; limit: number }) {
  requirePermission(actor, "payments.read");
  const db = ensureSeeded();
  let payments = db.payments.map((p) => ({
    ...p,
    userName: db.users.find((u) => u.id === db.bookings.find((b) => b.ref === p.bookingRef)?.userId)?.name ?? "—",
  }));
  if (q.status && q.status !== "ALL") payments = payments.filter((p) => p.status === q.status);
  return paginate(payments, q.page, q.limit);
}

export function listRefunds(actor: User, q: { status?: string; page: number; limit: number }) {
  requirePermission(actor, "payments.read");
  const db = ensureSeeded();
  let refunds = db.refunds;
  if (q.status && q.status !== "ALL") refunds = refunds.filter((r) => r.status === q.status);
  return paginate(refunds, q.page, q.limit);
}

/* ── Rides / reviews / complaints ────────────────────────── */

export function listRides(actor: User, q: { status?: string; page: number; limit: number }) {
  requirePermission(actor, "rides.read");
  const db = ensureSeeded();
  const rides = [
    ...db.rides.map((r) => ({
      id: r.id,
      from: r.from,
      to: r.to,
      date: r.date,
      departureTime: r.departureTime,
      pricePerSeat: r.pricePerSeat,
      seatsTotal: r.seatsTotal,
      status: r.status,
      driverName: db.users.find((u) => u.id === r.driverId)?.name ?? "Driver",
      source: "user-published" as const,
      bookings: db.rideBookings.filter((b) => b.rideId === r.id).length,
    })),
    ...db.rideTemplates.map((t) => ({
      id: t.id,
      from: t.from,
      to: t.to,
      date: "recurring",
      departureTime: t.departureTime,
      pricePerSeat: t.pricePerSeat,
      seatsTotal: t.seatsTotal,
      status: "PUBLISHED" as const,
      driverName: t.driver.name,
      source: "verified-partner" as const,
      bookings: db.rideBookings.filter((b) => b.rideId === t.id).length,
    })),
  ];
  const filtered = q.status && q.status !== "ALL" ? rides.filter((r) => r.status === q.status) : rides;
  return paginate(filtered, q.page, q.limit);
}

export function adminCancelRide(actor: User, rideId: string) {
  requirePermission(actor, "rides.write");
  const db = ensureSeeded();
  const ride = db.rides.find((r) => r.id === rideId);
  if (!ride) throw new NotFoundError("Only user-published rides can be cancelled by admins");
  ride.status = "CANCELLED";
  audit(db, actor, "RIDE_CANCELLED", `${ride.from} → ${ride.to} (${rideId})`);
  return ride;
}

export function listReviews(actor: User, q: { page: number; limit: number }) {
  requirePermission(actor, "reviews.read");
  const db = ensureSeeded();
  const reviews = db.reviews.map((r) => ({
    ...r,
    flagged: /\b(scam|fraud|cheat|worst|danger)\b/i.test(r.comment ?? ""),
  }));
  return paginate(reviews, q.page, q.limit);
}

export function deleteReview(actor: User, reviewId: string) {
  requirePermission(actor, "reviews.write");
  const db = ensureSeeded();
  const idx = db.reviews.findIndex((r) => r.id === reviewId);
  if (idx === -1) throw new NotFoundError("Review not found");
  const [removed] = db.reviews.splice(idx, 1);
  audit(db, actor, "REVIEW_DELETED", `${removed.rideId} by ${removed.authorName}`);
}

export function listComplaints(actor: User, q: { status?: string; page: number; limit: number }) {
  requirePermission(actor, "complaints.read");
  const db = ensureSeeded();
  let complaints = db.complaints;
  if (q.status && q.status !== "ALL") complaints = complaints.filter((c) => c.status === q.status);
  return paginate(complaints, q.page, q.limit);
}

export function updateComplaint(actor: User, id: string, status: "OPEN" | "IN_PROGRESS" | "RESOLVED") {
  requirePermission(actor, "complaints.write");
  const db = ensureSeeded();
  const complaint = db.complaints.find((c) => c.id === id);
  if (!complaint) throw new NotFoundError("Complaint not found");
  complaint.status = status;
  audit(db, actor, "COMPLAINT_STATUS", `${complaint.subject} → ${status}`);
  return complaint;
}

/** Public contact form — lands in the same complaints queue. */
export function createComplaint(input: {
  userId: string | null;
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
}) {
  const db = ensureSeeded();
  const complaint = {
    id: newId("cmp"),
    userId: input.userId,
    name: input.name,
    email: input.email,
    subject: input.subject,
    category: input.category,
    message: input.message,
    status: "OPEN" as const,
    createdAt: new Date().toISOString(),
  };
  db.complaints.unshift(complaint);
  return complaint;
}

/* ── Reports & audit ─────────────────────────────────────── */

export function reports(actor: User) {
  requirePermission(actor, "reports.read");
  const db = ensureSeeded();
  const paidBookings = db.bookings.filter((b) => b.paymentStatus === "PAID");
  const modeRevenue = { BUS: 0, TRAIN: 0, FLIGHT: 0, RIDE: 0 } as Record<string, number>;
  const modeCount = { BUS: 0, TRAIN: 0, FLIGHT: 0, RIDE: 0 } as Record<string, number>;
  for (const b of paidBookings) {
    modeRevenue[b.mode] += b.amount;
    modeCount[b.mode] += 1;
  }
  const cancellationRate =
    db.bookings.length > 0 ? Math.round((db.bookings.filter((b) => b.status === "CANCELLED").length / db.bookings.length) * 100) : 0;
  return {
    modeRevenue,
    modeCount,
    cancellationRate,
    avgTicketValue: paidBookings.length ? Math.round(paidBookings.reduce((s, b) => s + b.amount, 0) / paidBookings.length) : 0,
    topRoutes: Object.entries(
      db.bookings.reduce<Record<string, number>>((acc, b) => {
        const key = `${b.from} → ${b.to}`;
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      }, {}),
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([route, count]) => ({ route, count })),
  };
}

export function auditLog(actor: User) {
  if (actor.role !== "SUPER_ADMIN" && actor.role !== "ADMIN") {
    throw new ForbiddenError("Audit logs are restricted to admins");
  }
  const db = ensureSeeded();
  return db.auditLogs.map((a) => ({ ...a, actorName: db.users.find((u) => u.id === a.actorId)?.name ?? "Unknown" }));
}

export { audit, ConflictError };
