import type { Ride, RideBooking, User } from "@/types";
import type { RideEntity } from "@/server/db/store";
import { ensureSeeded } from "@/server/db/seed";
import type { Db, DbRideBooking } from "@/server/db/store";
import { newId, bookingRef, paginate } from "@/server/common/utils/core";
import { todayISO, addMinutesToTime } from "@/server/common/utils/datetime";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/server/common/errors";
import { notify } from "@/server/modules/auth/auth.service";
import * as repo from "./ride.repository";
import type { publishRideSchema } from "./ride.validation";
import type { z } from "zod";

/**
 * Carpooling service — publish wizard, search, seat booking with
 * overbooking prevention, driver approval, messaging, lifecycle.
 * Ownership is verified server-side for every mutation.
 */

type PublishInput = z.infer<typeof publishRideSchema>;

/* ── Search ─────────────────────────────────────────────────── */

const SLOT_RANGES: Record<string, [number, number]> = {
  morning: [6 * 60, 12 * 60],
  afternoon: [12 * 60, 18 * 60],
  evening: [18 * 60, 23 * 60 + 59],
  night: [0, 6 * 60],
};

export function searchRides(q: {
  from: string;
  to: string;
  date: string;
  seats: number;
  sort: "price" | "departure" | "rating" | "duration";
  minPrice?: number;
  maxPrice?: number;
  timeSlot: string;
  minRating?: number;
  instantOnly: string;
  page: number;
  limit: number;
}) {
  let rides = repo.ridesOnDate(q.date).filter(
    (r) =>
      r.from.toLowerCase() === q.from.toLowerCase() &&
      r.to.toLowerCase() === q.to.toLowerCase() &&
      r.status !== "CANCELLED" &&
      r.status !== "FULL" &&
      r.seatsAvailable >= q.seats,
  );

  if (q.minPrice !== undefined) rides = rides.filter((r) => r.pricePerSeat >= q.minPrice!);
  if (q.maxPrice !== undefined) rides = rides.filter((r) => r.pricePerSeat <= q.maxPrice!);
  if (q.minRating !== undefined) rides = rides.filter((r) => r.driver.rating >= q.minRating!);
  if (q.instantOnly === "true") rides = rides.filter((r) => r.instantBooking);
  if (q.timeSlot !== "any") {
    const [start, end] = SLOT_RANGES[q.timeSlot];
    rides = rides.filter((r) => {
      const t = Number(r.departureTime.slice(0, 2)) * 60 + Number(r.departureTime.slice(3, 5));
      return t >= start && t <= end;
    });
  }

  rides = [...rides].sort((a, b) => {
    switch (q.sort) {
      case "departure":
        return a.departureTime.localeCompare(b.departureTime);
      case "rating":
        return b.driver.rating - a.driver.rating;
      case "duration":
        return a.durationMinutes - b.durationMinutes;
      default:
        return a.pricePerSeat - b.pricePerSeat;
    }
  });

  return paginate(rides, q.page, q.limit);
}

/** Home page widget — upcoming available rides regardless of route. */
export function featuredRides(): Ride[] {
  const out: Ride[] = [];
  for (let d = 0; d < 3 && out.length < 8; d++) {
    const date = new Date();
    date.setDate(date.getDate() + d);
    const iso = date.toISOString().slice(0, 10);
    for (const r of repo.ridesOnDate(iso).filter((r) => r.status === "PUBLISHED")) {
      if (!out.some((x) => x.id === r.id)) out.push(r);
    }
  }
  return out.slice(0, 8);
}

export function getRideDetail(rideId: string, date?: string) {
  const ride = repo.findRideInstance(rideId, date);
  if (!ride) throw new NotFoundError("Ride not found");
  return { ride, reviews: rideReviews(rideId) };
}

export function rideReviews(rideId: string) {
  return ensureSeeded().reviews.filter((r) => r.rideId === rideId).slice().reverse();
}

/* ── Publish / manage (one-off rides) ─────────────────────── */

export function publishRide(user: User, input: PublishInput, asDraft = false): RideEntity {
  const db = ensureSeeded();
  if (input.date < todayISO()) {
    throw new ValidationError([{ path: "date", message: "Travel date cannot be in the past" }]);
  }
  const vehicle = { id: newId("veh"), ...input.vehicle };
  db.vehicles.push(vehicle);

  const entity: RideEntity = {
    id: newId("ride"),
    driverId: user.id,
    from: input.from,
    to: input.to,
    date: input.date,
    departureTime: input.departureTime,
    arrivalTime: addMinutesToTime(input.departureTime, input.durationMinutes),
    durationMinutes: input.durationMinutes,
    distanceKm: input.distanceKm,
    seatsTotal: input.seatsTotal,
    pricePerSeat: input.pricePerSeat,
    stops: input.stops.map((s, i) => ({ id: `st_${i}`, ...s })),
    preferences: { detour: 15, ...input.preferences, additionalInstructions: input.preferences.additionalInstructions ?? null },
    status: asDraft ? "DRAFT" : "PUBLISHED",
    rating: 0,
    ratingCount: 0,
    createdAt: new Date().toISOString(),
    vehicleId: vehicle.id,
  };
  db.rides.push(entity);
  if (!asDraft) {
    notify(db, user.id, "Ride published 🚗", `Your ${input.from} → ${input.to} ride is now live and searchable.`, "RIDE");
  }
  return entity;
}

export function updateRide(user: User, rideId: string, patch: Partial<PublishInput>): RideEntity {
  const db = ensureSeeded();
  const entity = requireOwnedEntity(db, user, rideId);
  if (entity.status === "COMPLETED") throw new ConflictError("Completed rides cannot be edited");

  if (patch.from) entity.from = patch.from;
  if (patch.to) entity.to = patch.to;
  if (patch.date) {
    if (patch.date < todayISO()) throw new ValidationError([{ path: "date", message: "Travel date cannot be in the past" }]);
    entity.date = patch.date;
  }
  if (patch.departureTime) entity.departureTime = patch.departureTime;
  if (patch.durationMinutes) {
    entity.durationMinutes = patch.durationMinutes;
    entity.arrivalTime = addMinutesToTime(entity.departureTime, patch.durationMinutes);
  }
  if (patch.distanceKm) entity.distanceKm = patch.distanceKm;
  if (patch.pricePerSeat) entity.pricePerSeat = patch.pricePerSeat;
  if (patch.stops) entity.stops = patch.stops.map((s, i) => ({ id: `st_${i}`, ...s }));
  if (patch.preferences) entity.preferences = { ...entity.preferences, ...patch.preferences };
  if (patch.seatsTotal) {
    const taken = repo.countSeatsTaken(rideId, entity.date);
    if (patch.seatsTotal < taken) {
      throw new ConflictError(`You already have ${taken} booked seat(s) — you cannot reduce below that`);
    }
    entity.seatsTotal = patch.seatsTotal;
  }
  return entity;
}

export function publishDraft(user: User, rideId: string): RideEntity {
  const db = ensureSeeded();
  const entity = requireOwnedEntity(db, user, rideId);
  if (entity.status !== "DRAFT") throw new ConflictError("Only draft rides can be published");
  if (entity.date < todayISO()) throw new ConflictError("This ride's date has passed — edit it before publishing");
  entity.status = "PUBLISHED";
  notify(db, user.id, "Ride published 🚗", `${entity.from} → ${entity.to} is live.`, "RIDE");
  return entity;
}

export function cancelRide(user: User, rideId: string): RideEntity {
  const db = ensureSeeded();
  const entity = requireOwnedEntity(db, user, rideId);
  if (entity.status === "CANCELLED") return entity;
  entity.status = "CANCELLED";
  // Release + notify passengers whose bookings were accepted.
  for (const b of db.rideBookings.filter(
    (b) => b.rideId === rideId && ["PENDING", "ACCEPTED", "CONFIRMED"].includes(b.status),
  )) {
    b.status = "CANCELLED";
    notify(db, b.userId, "Ride cancelled by driver", `The ${entity.from} → ${entity.to} ride was cancelled. You will be refunded in full if you had paid.`, "RIDE");
  }
  return entity;
}

export function completeRide(user: User, rideId: string): RideEntity {
  const db = ensureSeeded();
  const entity = requireOwnedEntity(db, user, rideId);
  if (entity.status === "COMPLETED") return entity;
  entity.status = "COMPLETED";
  for (const b of db.rideBookings.filter((b) => b.rideId === rideId && b.status === "CONFIRMED")) {
    b.status = "COMPLETED";
  }
  return entity;
}

export function myPublishedRides(user: User) {
  const db = ensureSeeded();
  return db.rides
    .filter((r) => r.driverId === user.id)
    .map((r) => {
      const bookings = db.rideBookings.filter((b) => b.rideId === r.id);
      return {
        ride: repo.entityToRide(r, db),
        bookings: bookings.map((b) => ({ ...b, passenger: db.users.find((u) => u.id === b.userId)?.name ?? "Passenger" })),
        pendingRequests: bookings.filter((b) => b.status === "PENDING").length,
      };
    })
    .sort((a, b) => b.ride.date.localeCompare(a.ride.date));
}

function requireOwnedEntity(db: Db, user: User, rideId: string): RideEntity {
  const entity = db.rides.find((r) => r.id === rideId);
  if (!entity) {
    // Recurring seed templates cannot be modified by platform users.
    if (repo.isTemplate(rideId)) {
      throw new ForbiddenError("This is a platform demo ride — publish your own ride to manage bookings");
    }
    throw new NotFoundError("Ride not found");
  }
  if (entity.driverId !== user.id && user.role === "USER") {
    throw new ForbiddenError("You can only manage your own rides");
  }
  return entity;
}

/* ── Booking a ride ───────────────────────────────────────── */

export function bookRide(
  user: User,
  input: { rideId: string; date: string; seats: number; pickupPoint: string; dropPoint: string; message?: string | null },
): { rideBooking: DbRideBooking; bookingRef: string; amount: number; instant: boolean } {
  const db = ensureSeeded();
  const ride = repo.findRideInstance(input.rideId, input.date);
  if (!ride) throw new NotFoundError("Ride not found");
  if (ride.status === "CANCELLED") throw new ConflictError("This ride was cancelled by the driver");
  if (ride.driverId === user.id) throw new ConflictError("You cannot book a seat on your own ride");
  // Recurring rides only run on specific weekdays — verify the travel date.
  if (repo.isTemplate(input.rideId)) {
    const template = db.rideTemplates.find((t) => t.id === input.rideId)!;
    const day = new Date(`${input.date}T00:00:00`).getDay();
    if (!template.days.includes(day)) {
      throw new ConflictError("This ride doesn't run on the selected date");
    }
  }
  if (input.date < todayISO()) throw new ConflictError("This ride has already departed");
  if (ride.seatsAvailable < input.seats) {
    throw new ConflictError(`Only ${ride.seatsAvailable} seat(s) available`);
  }
  if (ride.seatsAvailable - input.seats < 0) {
    throw new ConflictError("Not enough seats"); // guarded above; kept for safety
  }

  // Overbooking prevention: since Node handlers are single-threaded per
  // invocation, the synchronous read-modify-write below is atomic. With
  // the future Prisma repository this becomes a transaction with a
  // conditional UPDATE (SELECT … FOR UPDATE equivalent).
  repo.takeOccSeats(input.rideId, input.date, input.seats);

  const instant = ride.instantBooking;
  const rideBooking: DbRideBooking = {
    id: newId("rbk"),
    rideId: input.rideId,
    driverId: ride.driverId,
    userId: user.id,
    passengerName: user.name,
    seats: input.seats,
    message: input.message ?? null,
    status: instant ? "ACCEPTED" : "PENDING",
    totalPrice: ride.pricePerSeat * input.seats,
    pickupPoint: input.pickupPoint,
    dropPoint: input.dropPoint,
    date: input.date,
    createdAt: new Date().toISOString(),
  };
  db.rideBookings.push(rideBooking);

  const ref = bookingRef("RIDE");
  notify(
    db,
    ride.driverId,
    instant ? "New ride booking 🚗" : "New seat request ⏳",
    instant
      ? `${user.name} instantly booked ${input.seats} seat(s) on your ${ride.from} → ${ride.to} ride.`
      : `${user.name} requested ${input.seats} seat(s) on your ${ride.from} → ${ride.to} ride.`,
    "RIDE",
  );

  return {
    rideBooking,
    bookingRef: ref,
    amount: rideBooking.totalPrice,
    instant,
  };
}

export function actOnBooking(user: User, bookingId: string, action: "accept" | "reject") {
  const db = ensureSeeded();
  const booking = requireDriverBooking(db, user, bookingId);
  if (booking.status !== "PENDING") throw new ConflictError("This request has already been actioned");

  if (action === "accept") {
    booking.status = "ACCEPTED";
    notify(db, booking.userId, "Seat request accepted 🎉", `${booking.passengerName}, your request was accepted. Complete payment to confirm your seat.`, "RIDE");
  } else {
    booking.status = "REJECTED";
    repo.releaseOccSeats(booking.rideId, rideDate(db, booking), booking.seats);
    notify(db, booking.userId, "Seat request rejected", `The driver could not accept your request on this ride.`, "RIDE");
  }
  return booking;
}

function rideDate(db: Db, booking: DbRideBooking): string {
  // The occurrence date is persisted on the booking itself.
  if (booking.date) return booking.date;
  const entity = db.rides.find((r) => r.id === booking.rideId);
  if (entity) return entity.date;
  // Legacy fallback for bookings created before the date field existed.
  const unified = db.bookings.find((b) => b.rideBookingId === booking.id);
  return unified?.travelDate ?? todayISO();
}

export function cancelRideBooking(user: User, bookingId: string): DbRideBooking {
  const db = ensureSeeded();
  const booking = db.rideBookings.find((b) => b.id === bookingId);
  if (!booking) throw new NotFoundError("Ride booking not found");
  const isDriver = booking.driverId === user.id;
  if (booking.userId !== user.id && !isDriver && user.role === "USER") {
    throw new ForbiddenError("You can only cancel your own bookings");
  }
  if (!["PENDING", "ACCEPTED", "CONFIRMED"].includes(booking.status)) {
    throw new ConflictError("This booking can no longer be cancelled");
  }
  booking.status = "CANCELLED";
  repo.releaseOccSeats(booking.rideId, rideDate(db, booking), booking.seats);
  const other = booking.userId === user.id ? booking.driverId : booking.userId;
  notify(db, other, "Ride booking cancelled", `A booking on ${booking.passengerName}'s ride was cancelled.`, "RIDE");
  return booking;
}

export function markRideBookingCompleted(bookingId: string): void {
  const db = ensureSeeded();
  const b = db.rideBookings.find((x) => x.id === bookingId);
  if (b && b.status === "CONFIRMED") b.status = "COMPLETED";
}

export function myRideBookings(user: User) {
  const db = ensureSeeded();
  return db.rideBookings
    .filter((b) => b.userId === user.id)
    .map((b) => ({
      ...b,
      ride: repo.findRideInstance(b.rideId, rideDate(db, b)),
      unified: db.bookings.find((x) => x.rideBookingId === b.id) ?? null,
    }))
    .filter((x) => x.ride !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function rideBookingsForDriver(user: User) {
  const db = ensureSeeded();
  return db.rideBookings
    .filter((b) => b.driverId === user.id)
    .map((b) => ({
      ...b,
      ride: repo.findRideInstance(b.rideId, rideDate(db, b)),
      passengerPhone: db.users.find((u) => u.id === b.userId)?.phone ?? null,
    }))
    .filter((x) => x.ride !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function requireDriverBooking(db: Db, user: User, bookingId: string): DbRideBooking {
  const booking = db.rideBookings.find((b) => b.id === bookingId);
  if (!booking) throw new NotFoundError("Booking request not found");
  if (booking.driverId !== user.id && user.role === "USER") {
    throw new ForbiddenError("Only the driver can accept or reject this request");
  }
  return booking;
}

/* ── Messaging ────────────────────────────────────────────── */

export function addRideMessage(user: User, bookingId: string, text: string) {
  const db = ensureSeeded();
  const booking = db.rideBookings.find((b) => b.id === bookingId);
  if (!booking) throw new NotFoundError("Conversation not found");
  if (booking.userId !== user.id && booking.driverId !== user.id) {
    throw new ForbiddenError("This conversation is private");
  }
  const message = {
    id: newId("msg"),
    bookingId,
    senderId: user.id,
    senderName: user.name,
    text,
    createdAt: new Date().toISOString(),
  };
  db.rideMessages.push(message);
  const other = booking.userId === user.id ? booking.driverId : booking.userId;
  notify(db, other, "New message 💬", `${user.name}: ${text.slice(0, 80)}`, "MESSAGE");
  return message;
}

export function rideThread(user: User, bookingId: string) {
  const db = ensureSeeded();
  const booking = db.rideBookings.find((b) => b.id === bookingId);
  if (!booking) throw new NotFoundError("Conversation not found");
  if (booking.userId !== user.id && booking.driverId !== user.id) {
    throw new ForbiddenError("This conversation is private");
  }
  return {
    booking,
    messages: db.rideMessages.filter((m) => m.bookingId === bookingId),
    counterpart:
      db.users.find((u) => u.id === (booking.userId === user.id ? booking.driverId : booking.userId))?.name ?? "Driver",
  };
}

export function myThreads(user: User) {
  const db = ensureSeeded();
  const bookings = db.rideBookings.filter((b) => b.userId === user.id || b.driverId === user.id);
  return bookings.map((b) => {
    const otherId = b.userId === user.id ? b.driverId : b.userId;
    const last = db.rideMessages.filter((m) => m.bookingId === b.id).slice(-1)[0];
    return {
      bookingId: b.id,
      withUser: db.users.find((u) => u.id === otherId)?.name ?? "Driver",
      rideLabel: `${b.pickupPoint.split(",")[0]} → ${b.dropPoint.split(",")[0]}`,
      status: b.status,
      lastMessage: last?.text ?? b.message ?? "No messages yet",
      lastAt: last?.createdAt ?? b.createdAt,
    };
  }).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/* ── Reviews ──────────────────────────────────────────────── */

export function createRideReview(user: User, rideId: string, rating: number, comment?: string) {
  const db = ensureSeeded();
  const eligible = db.rideBookings.find(
    (b) => b.userId === user.id && b.rideId === rideId && b.status === "COMPLETED",
  );
  if (!eligible) {
    throw new ConflictError("You can review a ride only after a completed trip");
  }
  const existing = db.reviews.find((r) => r.rideId === rideId && r.authorId === user.id);
  if (existing) throw new ConflictError("You have already reviewed this ride");

  const review = {
    id: newId("rev"),
    rideId,
    authorId: user.id,
    authorName: user.name,
    rating,
    comment: comment ?? null,
    createdAt: new Date().toISOString(),
  };
  db.reviews.push(review);

  // Update the aggregate on entity or template.
  const entity = db.rides.find((r) => r.id === rideId);
  if (entity) {
    entity.ratingCount += 1;
    entity.rating = (entity.rating * (entity.ratingCount - 1) + rating) / entity.ratingCount;
  } else {
    const template = db.rideTemplates.find((t) => t.id === rideId);
    if (template) {
      template.ratingCount += 1;
      template.rating = (template.rating * (template.ratingCount - 1) + rating) / template.ratingCount;
    }
  }
  return review;
}

export type { RideBooking };
