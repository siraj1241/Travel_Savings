import { env } from "@/server/config/env";
import { createEmptyStore, type Db, type DbUser } from "../store";
import { buildBusSchedules } from "./buses";
import { buildTrainSchedules } from "./trains";
import { buildFlightSchedules } from "./flights";
import { buildRideTemplates, SEED_RIDE_REVIEWS } from "./rides";
import type { Booking, BookingStatus, Payment, Refund, TravelMode } from "@/types";

/**
 * Development seed. Creates the platform accounts, demo users with
 * realistic history (bookings, payments, reviews, complaints), and the
 * static inventory (buses / trains / flights / recurring rides).
 */

const HASH_ADMIN = "$2a$10$0qCkZoqBUmMGUk85.WeWj.YguwhyggTojFvF/nN.3RX1s.dduANMK"; // Admin@12345
const HASH_DEMO = "$2a$10$mkUPDXzwgs8PpH0rNVEMWuz9FaQGu/9HW2WLqEx021DjIFFcIGGX6"; // Demo@12345
const HASH_USER = "$2a$10$4seq2o4dVy0GxUlQqo6Kwe5pgzwVg6H90ZrwBFIysV7kpde5NxEpS"; // User@12345

function user(
  id: string,
  name: string,
  email: string,
  phone: string,
  passwordHash: string,
  role: DbUser["role"],
  createdAt: string,
  verified = true,
): DbUser {
  return {
    id,
    name,
    email,
    phone,
    passwordHash,
    role,
    emailVerified: verified,
    phoneVerified: verified,
    avatarUrl: null,
    status: "ACTIVE",
    createdAt,
  };
}

function daysAgo(n: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, (n * 7) % 60, 0, 0);
  return d.toISOString();
}

function pastDate(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function seedStore(): Db {
  const db = createEmptyStore();

  /* ── Accounts ─────────────────────────────────────────────── */
  db.users.push(
    user("usr_admin", "Platform Admin", env.SEED_ADMIN_EMAIL, "+919000000001", HASH_ADMIN, "SUPER_ADMIN", "2024-01-01T09:00:00.000Z"),
    user("usr_ops", "Ops Manager", "ops@travelsaver.dev", "+919000000002", HASH_ADMIN, "OPERATIONS", "2024-01-15T09:00:00.000Z"),
    user("usr_support", "Support Agent", "support@travelsaver.dev", "+919000000003", HASH_ADMIN, "SUPPORT", "2024-02-01T09:00:00.000Z"),
    user("usr_finance", "Finance Controller", "finance@travelsaver.dev", "+919000000004", HASH_ADMIN, "FINANCE", "2024-02-10T09:00:00.000Z"),
    user("usr_demo", "Demo Traveller", "demo@travelsaver.dev", "+919812345678", HASH_DEMO, "USER", "2024-03-05T09:00:00.000Z"),
    ...[
      ["usr_1", "Aarav Sharma", "aarav.sharma@example.com", "+919810011001"],
      ["usr_2", "Priya Nair", "priya.nair@example.com", "+919810011002"],
      ["usr_3", "Rohan Mehta", "rohan.mehta@example.com", "+919810011003"],
      ["usr_4", "Sneha Kulkarni", "sneha.k@example.com", "+919810011004"],
      ["usr_5", "Aditya Verma", "aditya.verma@example.com", "+919810011005"],
      ["usr_6", "Fatima Khan", "fatima.k@example.com", "+919810011006"],
      ["usr_7", "Vivek Pillai", "vivek.pillai@example.com", "+919810011007"],
      ["usr_8", "Ananya Bose", "ananya.bose@example.com", "+919810011008"],
    ].map(([id, name, email, phone], i) =>
      user(id as string, name as string, email as string, phone as string, HASH_USER, "USER", daysAgo(90 - i * 9)),
    ),
  );

  /* ── Static inventory ─────────────────────────────────────── */
  db.busSchedules.push(...buildBusSchedules());
  db.trainSchedules.push(...buildTrainSchedules());
  db.flightSchedules.push(...buildFlightSchedules());
  db.rideTemplates.push(...buildRideTemplates());

  db.reviews.push(
    ...SEED_RIDE_REVIEWS.map((r, i) => ({
      id: `rev_seed_${i}`,
      rideId: r.rideId,
      authorId: `usr_${(i % 8) + 1}`,
      authorName: r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: daysAgo(12 + i * 3),
    })),
  );

  /* ── Demo traveller's saved data ───────────────────────────── */
  db.savedTravellers.push(
    { id: "st_1", name: "Demo Traveller", age: 29, gender: "MALE", idType: "AADHAAR", idNumber: "XXXX-XXXX-4821", phone: "+919812345678" },
    { id: "st_2", name: "Kavya Traveller", age: 26, gender: "FEMALE", idType: "AADHAAR", idNumber: "XXXX-XXXX-7734", phone: "+919812345679" },
  );
  db.favourites.push(
    { id: "fav_1", city: "Coorg", state: "Karnataka", note: "Coffee estates in winter" },
    { id: "fav_2", city: "Goa", state: "Goa", note: "Beach shacks at Palolem" },
  );

  /* ── Historical bookings & payments (admin analytics) ─────── */
  const historySpec: Array<{
    ref: string;
    userId: string;
    mode: TravelMode;
    title: string;
    from: string;
    to: string;
    days: number;
    amount: number;
    status: BookingStatus;
  }> = [
    { ref: "TB-8F41A2C0", userId: "usr_1", mode: "BUS", title: "VRL Travels · AC Sleeper", from: "Bangalore", to: "Chennai", days: 3, amount: 1798, status: "COMPLETED" },
    { ref: "TF-31D7B9E4", userId: "usr_1", mode: "FLIGHT", title: "IndiGo 6E-6012 · Economy", from: "Bangalore", to: "Delhi", days: 9, amount: 6950, status: "COMPLETED" },
    { ref: "TD-52C8A1F3", userId: "usr_2", mode: "RIDE", title: "Carpool · Rakesh Menon", from: "Bangalore", to: "Chennai", days: 2, amount: 650, status: "COMPLETED" },
    { ref: "TR-71E4C6B2", userId: "usr_2", mode: "TRAIN", title: "12675 Brindavan Express · CC", from: "Bangalore", to: "Chennai", days: 6, amount: 1410, status: "COMPLETED" },
    { ref: "TB-9A32F5D1", userId: "usr_3", mode: "BUS", title: "Zingbus Plus · AC Seater", from: "Delhi", to: "Jaipur", days: 12, amount: 1298, status: "COMPLETED" },
    { ref: "TD-40B9E8A7", userId: "usr_3", mode: "RIDE", title: "Carpool · Pooja Sharma", from: "Delhi", to: "Jaipur", days: 1, amount: 500, status: "CANCELLED" },
    { ref: "TF-6C2D9E15", userId: "usr_4", mode: "FLIGHT", title: "Vistara UK-844 · Economy", from: "Bangalore", to: "Mumbai", days: 4, amount: 5888, status: "COMPLETED" },
    { ref: "TR-1D8F3B7C", userId: "usr_4", mode: "TRAIN", title: "10103 Mandovi Express · SL", from: "Mumbai", to: "Goa", days: 15, amount: 930, status: "COMPLETED" },
    { ref: "TB-3E7A1C9D", userId: "usr_5", mode: "BUS", title: "IntrCity SmartBus · Scania Sleeper", from: "Mumbai", to: "Goa", days: 8, amount: 1399, status: "COMPLETED" },
    { ref: "TD-77F2C4E9", userId: "usr_6", mode: "RIDE", title: "Carpool · Farhan Sheikh", from: "Mumbai", to: "Pune", days: 5, amount: 450, status: "COMPLETED" },
    { ref: "TF-95B1E6D3", userId: "usr_7", mode: "FLIGHT", title: "Akasa QP-1488 · Economy", from: "Bangalore", to: "Hyderabad", days: 7, amount: 3883, status: "COMPLETED" },
    { ref: "TR-24C6E8F1", userId: "usr_8", mode: "TRAIN", title: "12958 Ajmer Shatabdi · CC", from: "Delhi", to: "Jaipur", days: 10, amount: 915, status: "COMPLETED" },
  ];

  for (const h of historySpec) {
    const created = daysAgo(h.days + 2);
    const travelDate = pastDate(h.days);
    const booking: Booking = {
      ref: h.ref,
      userId: h.userId,
      mode: h.mode,
      itemId: "seed",
      title: h.title,
      from: h.from,
      to: h.to,
      travelDate,
      departureTime: h.mode === "FLIGHT" ? "06:05" : h.mode === "TRAIN" ? "07:50" : "22:30",
      arrivalTime: h.mode === "FLIGHT" ? "07:20" : h.mode === "TRAIN" ? "13:35" : "05:45",
      passengers: [{ name: "Passenger", age: 30, gender: "MALE" }],
      seatNumbers: h.mode === "RIDE" ? [] : ["A1"],
      amount: h.amount,
      status: h.status,
      paymentStatus: h.status === "CANCELLED" ? "REFUNDED" : "PAID",
      payableBy: created,
      cancelUntil: travelDate,
      cancellationCharges: h.status === "CANCELLED" ? Math.round(h.amount * 0.25) : 0,
      createdAt: created,
      updatedAt: created,
    };
    db.bookings.push(booking);

    const payment: Payment = {
      id: `pay_${h.ref.toLowerCase()}`,
      bookingRef: h.ref,
      amount: h.amount,
      method: h.mode === "FLIGHT" ? "UPI" : ["CARD", "UPI", "NETBANKING"][h.ref.length % 3],
      status: h.status === "CANCELLED" ? "PAID" : "PAID",
      orderRef: `order_${h.ref.toLowerCase()}`,
      createdAt: created,
    };
    db.payments.push(payment);

    if (h.status === "CANCELLED") {
      const refund: Refund = {
        id: `ref_${h.ref.toLowerCase()}`,
        bookingRef: h.ref,
        paymentId: payment.id,
        amount: h.amount - Math.round(h.amount * 0.25),
        status: "PROCESSED",
        reason: "Cancelled by user before departure",
        createdAt: daysAgo(h.days),
      };
      db.refunds.push(refund);
    }
  }

  /* ── Notifications / complaints for the demo experience ───── */
  db.notifications.push(
    {
      id: "ntf_1",
      userId: "usr_demo",
      type: "WELCOME",
      title: "Welcome to TravelSaver 🎉",
      body: "Verify your email to unlock instant ride booking and save 10% on your first bus trip.",
      read: false,
      createdAt: daysAgo(3),
    },
    {
      id: "ntf_2",
      userId: "usr_demo",
      type: "OFFER",
      title: "Weekend saver fares live",
      body: "Bangalore → Chennai rides from ₹550 this weekend. Seats fill fast!",
      read: false,
      createdAt: daysAgo(1, 18),
    },
  );

  db.complaints.push(
    {
      id: "cmp_1",
      userId: null,
      name: "Manish Gupta",
      email: "manish.g@example.com",
      subject: "Bus arrived 40 minutes late",
      category: "BUS",
      message: "My Zingbus Plus bus (Delhi→Jaipur) departed 40 minutes after the scheduled time. Requesting a partial refund as per policy.",
      status: "IN_PROGRESS",
      createdAt: daysAgo(2),
    },
    {
      id: "cmp_2",
      userId: null,
      name: "Lakshmi Rao",
      email: "lakshmi.rao@example.com",
      subject: "Driver cancelled 2 hours before ride",
      category: "RIDE",
      message: "The carpool driver cancelled our confirmed ride from Bangalore to Coorg very late. I had to book a last-minute bus at double the price.",
      status: "OPEN",
      createdAt: daysAgo(1),
    },
  );

  db.seededAt = new Date().toISOString();
  return db;
}

/** Idempotently attach the seeded store to the singleton. */
export function ensureSeeded(): Db {
  const g = globalThis as typeof globalThis & { __travelSaverDb?: Db };
  if (g.__travelSaverDb && g.__travelSaverDb.users.length > 0) return g.__travelSaverDb;
  const db = seedStore();
  g.__travelSaverDb = db;
  return db;
}
