import type { Booking, Passenger, Ride, User, TravelMode } from "@/types";
import { ensureSeeded } from "@/server/db/seed";
import type { Db, DbRideBooking } from "@/server/db/store";
import { bookingRef, newId, paginate } from "@/server/common/utils/core";
import { cancellationCharge } from "@/server/common/utils/money";
import { notify } from "@/server/modules/auth/auth.service";
import { NotFoundError, ForbiddenError, ConflictError, ValidationError } from "@/server/common/errors";
import { addMinutes } from "date-fns";
import * as busService from "@/server/modules/buses/bus.service";
import * as trainService from "@/server/modules/trains/train.service";
import * as flightService from "@/server/modules/flights/flight.service";
import * as rideRepo from "@/server/modules/rides/ride.repository";

/**
 * Centralized booking lifecycle for every travel mode.
 *
 * Money is always computed server-side from authoritative inventory —
 * prices sent by the frontend are never trusted. Seat holds expire
 * automatically if payment isn't completed.
 */

const HOLD_MINUTES = 15;

export function expireStaleHolds(db: Db): void {
  const now = new Date();
  for (const b of db.bookings) {
    if (b.status === "PENDING" && b.paymentStatus === "PENDING" && new Date(b.payableBy) < now) {
      b.status = "CANCELLED";
      b.updatedAt = now.toISOString();
      releaseInventory(db, b);
      const payment = db.payments.find((p) => p.bookingRef === b.ref && p.status === "PENDING");
      if (payment) payment.status = "FAILED";
    }
  }
}

function releaseInventory(db: Db, b: Booking): void {
  switch (b.mode) {
    case "BUS":
      busService.repo.releaseSeats(b.itemId, b.travelDate, b.seatNumbers.map((n) => `${b.itemId}-${n}`));
      break;
    case "TRAIN": {
      const cls = b.passengers[0]?.seatNumber?.split(" ")[0] ?? "SL";
      trainService.releaseTrainSeats(b.itemId, b.travelDate, cls, b.passengers.length);
      break;
    }
    case "FLIGHT":
      flightService.releaseFlightSeats(b.itemId, b.travelDate, b.seatNumbers);
      break;
    case "RIDE": {
      const rb = b.rideBookingId ? db.rideBookings.find((x) => x.id === b.rideBookingId) : undefined;
      if (rb && ["PENDING", "ACCEPTED", "CONFIRMED"].includes(rb.status)) {
        rideRepo.releaseOccSeats(rb.rideId, b.travelDate, rb.seats);
        rb.status = "CANCELLED";
      }
      break;
    }
  }
}

/* ── Creation flows (per mode) ───────────────────────────── */

export function createBusBooking(
  user: User,
  input: {
    scheduleId: string;
    date: string;
    seatIds: string[];
    boardingPoint: string;
    droppingPoint: string;
    passengerName: string;
    passengerAge: number;
    passengerPhone: string;
    contactEmail: string;
  },
): Booking {
  const db = ensureSeeded();
  const passengers: Passenger[] = input.seatIds.map((id) => {
    const number = id.split("-").slice(1).join("-");
    return { name: input.passengerName, age: input.passengerAge, gender: "OTHER", seatNumber: number };
  });
  const { schedule, amount, seatNumbers } = busService.reserveBusSeats(
    input.scheduleId,
    input.date,
    input.seatIds,
    input.seatIds.length,
  );
  const now = new Date();
  const booking: Booking = {
    ref: bookingRef("BUS"),
    userId: user.id,
    mode: "BUS",
    itemId: schedule.id,
    title: `${schedule.operator.name} · ${schedule.busType}`,
    from: schedule.from,
    to: schedule.to,
    travelDate: input.date,
    departureTime: schedule.departureTime,
    arrivalTime: schedule.arrivalTime,
    passengers,
    seatNumbers,
    amount,
    status: "PENDING",
    paymentStatus: "PENDING",
    payableBy: addMinutes(now, HOLD_MINUTES).toISOString(),
    cancelUntil: `${input.date}T${schedule.departureTime}:00`,
    cancellationCharges: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.bookings.push(booking);
  createPendingPayment(db, booking, `Boarding: ${input.boardingPoint} · Drop: ${input.droppingPoint}`);
  return booking;
}

export function createTrainBooking(
  user: User,
  input: { trainId: string; date: string; classCode: string; passengers: Passenger[]; contactEmail: string },
): Booking {
  const db = ensureSeeded();
  const { train, amount, ticketType, coachHint } = trainService.reserveTrainSeats(
    input.trainId,
    input.date,
    input.classCode,
    input.passengers.length,
  );
  const cls = train.classes.find((c) => c.code === input.classCode);
  const now = new Date();
  const booking: Booking = {
    ref: bookingRef("TRAIN"),
    userId: user.id,
    mode: "TRAIN",
    itemId: train.id,
    title: `${train.number} ${train.name} · ${cls?.name ?? input.classCode}`,
    from: train.from,
    to: train.to,
    travelDate: input.date,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    passengers: input.passengers.map((p, i) => ({ ...p, seatNumber: `${ticketType}-${i + 1}` })),
    seatNumbers: [coachHint],
    amount,
    status: "PENDING",
    paymentStatus: "PENDING",
    payableBy: addMinutes(now, HOLD_MINUTES).toISOString(),
    cancelUntil: `${input.date}T${train.departureTime}:00`,
    cancellationCharges: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.bookings.push(booking);
  createPendingPayment(db, booking, `Class ${input.classCode} · ${ticketType === "CNF" ? "Confirmed at payment" : "Ticket type: " + ticketType}`);
  return booking;
}

export function createFlightBooking(
  user: User,
  input: {
    flightId: string;
    date: string;
    cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS";
    seatNumbers: string[];
    passengers: Passenger[];
    contactEmail: string;
  },
): Booking {
  const db = ensureSeeded();
  const { flight, seatFee } = flightService.reserveFlightSeats(input.flightId, input.date, input.seatNumbers);
  const fare = flight.fare[input.cabin] ?? flight.fare.ECONOMY;
  const remainingSeats = fare.seatsLeft - input.passengers.length;
  if (remainingSeats < 0) throw new ConflictError("Not enough seats left on this flight");
  const amount = fare.total * input.passengers.length + seatFee;
  const now = new Date();
  const booking: Booking = {
    ref: bookingRef("FLIGHT"),
    userId: user.id,
    mode: "FLIGHT",
    itemId: flight.id,
    title: `${flight.airline} ${flight.flightNumber} · ${input.cabin}`,
    from: flight.from,
    to: flight.to,
    travelDate: input.date,
    departureTime: flight.departureTime,
    arrivalTime: flight.arrivalTime,
    passengers: input.passengers.map((p, i) => ({ ...p, seatNumber: input.seatNumbers[i] })),
    seatNumbers: input.seatNumbers,
    amount,
    status: "PENDING",
    paymentStatus: "PENDING",
    payableBy: addMinutes(now, HOLD_MINUTES).toISOString(),
    cancelUntil: `${input.date}T${flight.departureTime}:00`,
    cancellationCharges: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.bookings.push(booking);
  createPendingPayment(db, booking, `Cabin ${input.cabin}${seatFee ? ` · Seat fees ₹${seatFee}` : ""}`);
  return booking;
}

/** Ride bookings link the unified record to the ride booking id. */
export function linkRideBooking(user: User, rb: DbRideBooking, ride: Ride, ref: string): Booking {
  const db = ensureSeeded();
  const now = new Date();
  const booking: Booking = {
    ref,
    userId: user.id,
    mode: "RIDE",
    itemId: ride.id,
    rideBookingId: rb.id,
    title: `Carpool · ${ride.driver.name}`,
    from: ride.from,
    to: ride.to,
    travelDate: ride.date,
    departureTime: ride.departureTime,
    arrivalTime: ride.arrivalTime,
    passengers: [{ name: user.name, age: 30, gender: "OTHER" }],
    seatNumbers: [],
    amount: rb.totalPrice,
    status: "PENDING",
    paymentStatus: "PENDING",
    payableBy: addMinutes(now, HOLD_MINUTES).toISOString(),
    cancelUntil: `${ride.date}T${ride.departureTime}:00`,
    cancellationCharges: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.bookings.push(booking);
  createPendingPayment(db, booking, `Carpool · ${rb.pickupPoint} → ${rb.dropPoint}`);
  return booking;
}

function createPendingPayment(db: Db, booking: Booking, note: string): void {
  db.payments.push({
    id: newId("pay"),
    bookingRef: booking.ref,
    amount: booking.amount,
    method: "PENDING",
    status: "PENDING",
    orderRef: null as unknown as string,
    createdAt: new Date().toISOString(),
  });
  void note;
}

/* ── Queries ──────────────────────────────────────────────── */

export function myBookings(
  user: User,
  filters: { mode: TravelMode | "ALL"; status: string; q?: string; page: number; limit: number },
) {
  const db = ensureSeeded();
  expireStaleHolds(db);
  let items = db.bookings.filter((b) => b.userId === user.id);
  if (filters.mode !== "ALL") items = items.filter((b) => b.mode === filters.mode);
  if (filters.status !== "ALL") items = items.filter((b) => b.status === filters.status);
  if (filters.q) {
    const q = filters.q.toLowerCase();
    items = items.filter(
      (b) =>
        b.ref.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.from.toLowerCase().includes(q) ||
        b.to.toLowerCase().includes(q),
    );
  }
  items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return paginate(items, filters.page, filters.limit);
}

export function getBooking(user: User, ref: string): Booking {
  const db = ensureSeeded();
  expireStaleHolds(db);
  const booking = db.bookings.find((b) => b.ref === ref);
  if (!booking) throw new NotFoundError("Booking not found");
  if (booking.userId !== user.id && user.role === "USER") {
    throw new ForbiddenError("This booking belongs to another traveller");
  }
  return booking;
}

/* ── Cancellation ─────────────────────────────────────────── */

export function cancelBooking(user: User, ref: string, reason?: string) {
  const db = ensureSeeded();
  const booking = getBooking(user, ref);
  if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
    throw new ConflictError("This booking can no longer be cancelled");
  }
  if (booking.cancelUntil && new Date(booking.cancelUntil) < new Date()) {
    throw new ConflictError("The cancellation window for this booking has closed");
  }

  let refundAmount = 0;
  if (booking.paymentStatus === "PAID") {
    const hoursBefore = booking.cancelUntil
      ? (new Date(booking.cancelUntil).getTime() - Date.now()) / 3_600_000
      : 0;
    const charge = cancellationCharge(booking.amount, hoursBefore);
    refundAmount = booking.amount - charge;
    booking.cancellationCharges = charge;
    const payment = db.payments.find((p) => p.bookingRef === booking.ref && p.status === "PAID");
    if (payment && refundAmount > 0) {
      db.refunds.push({
        id: newId("rfd"),
        bookingRef: booking.ref,
        paymentId: payment.id,
        amount: refundAmount,
        status: "PROCESSED",
        reason: reason ?? "Cancelled by traveller",
        createdAt: new Date().toISOString(),
      });
      booking.paymentStatus = "REFUNDED";
    } else if (payment) {
      booking.paymentStatus = "REFUNDED";
    }
  } else if (booking.paymentStatus === "PENDING") {
    const payment = db.payments.find((p) => p.bookingRef === booking.ref && p.status === "PENDING");
    if (payment) payment.status = "FAILED";
    booking.paymentStatus = "FAILED";
  }

  booking.status = "CANCELLED";
  booking.updatedAt = new Date().toISOString();
  releaseInventory(db, booking);

  notify(db, booking.userId, "Booking cancelled", `${ref} has been cancelled.${refundAmount > 0 ? ` ₹${refundAmount} will be refunded in 5-7 business days.` : ""}`, "BOOKING");
  return { booking, refundAmount };
}

/** Payment succeeded → confirm the booking (called by payments module). */
export function confirmBooking(db: Db, booking: Booking): void {
  booking.status = "CONFIRMED";
  booking.paymentStatus = "PAID";
  booking.updatedAt = new Date().toISOString();
  notify(db, booking.userId, "Booking confirmed 🎉", `${booking.ref} is confirmed — check your ticket under My Bookings.`, "BOOKING");
}

/** Idempotency for booking creation. */
export function withIdempotency<T>(db: Db, key: string | null, fn: () => T): T {
  if (!key) return fn();
  const existingRef = db.idempotencyKeys.get(key);
  if (existingRef) {
    const existing = db.bookings.find((b) => b.ref === existingRef);
    if (existing) return existing as unknown as T;
  }
  const result = fn();
  db.idempotencyKeys.set(key, (result as unknown as Booking).ref);
  return result;
}

export function validateBookingRef(ref: string): void {
  if (!/^(TB|TR|TF|TD)-[A-F0-9]{8}$/.test(ref)) {
    throw new ValidationError([{ path: "ref", message: "Invalid booking reference" }]);
  }
}
