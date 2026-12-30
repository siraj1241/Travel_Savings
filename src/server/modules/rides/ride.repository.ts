import type { Ride, RideStop } from "@/types";
import { ensureSeeded } from "@/server/db/seed";
import type { Db, RideEntity, RideTemplate } from "@/server/db/store";
import { addMinutesToTime } from "@/server/common/utils/datetime";

/**
 * Ride repository — unifies recurring seed "templates" and user-published
 * one-off rides under one `Ride` shape. Occurrences are keyed
 * `${rideId}::${date}` for seat occupancy.
 */

export function occKey(rideId: string, date: string): string {
  return `${rideId}::${date}`;
}

function stopsFor(template: { stops: RideStop[] }, durationMinutes: number): RideStop[] {
  return template.stops.map((s) => ({
    ...s,
    minutesFromStart: Math.round((s.minutesFromStart / Math.max(template.stops[template.stops.length - 1].minutesFromStart, 1)) * durationMinutes) || s.minutesFromStart,
  }));
}

/** Convert a recurring template into a concrete ride instance for a date. */
export function templateToRide(t: RideTemplate, date: string): Ride {
  const db = ensureSeeded();
  const taken = db.rideOccSeats.get(occKey(t.id, date)) ?? 0;
  return {
    id: t.id,
    driverId: t.driver.id,
    driver: t.driver,
    vehicle: t.vehicle,
    from: t.from,
    to: t.to,
    date,
    departureTime: t.departureTime,
    arrivalTime: addMinutesToTime(t.departureTime, t.durationMinutes),
    durationMinutes: t.durationMinutes,
    distanceKm: t.distanceKm,
    seatsTotal: t.seatsTotal,
    seatsAvailable: Math.max(t.seatsTotal - taken, 0),
    pricePerSeat: t.pricePerSeat,
    stops: t.stops,
    preferences: t.preferences,
    status: t.seatsTotal - taken <= 0 ? "FULL" : "PUBLISHED",
    rating: t.rating,
    ratingCount: t.ratingCount,
    instantBooking: t.preferences.instantBooking,
    createdAt: t.driver.memberSince,
  };
}

export function entityToRide(e: RideEntity, db: Db): Ride {
  const user = db.users.find((u) => u.id === e.driverId);
  const vehicle = db.vehicles.find((v) => v.id === e.vehicleId);
  const taken = db.rideBookings
    .filter((b) => b.rideId === e.id && ["ACCEPTED", "CONFIRMED", "COMPLETED", "PENDING"].includes(b.status))
    .reduce((sum, b) => sum + b.seats, 0);
  const ridesDone = db.rideBookings.filter((b) => b.rideId === e.id && b.status === "COMPLETED").length;
  const reviews = db.reviews.filter((r) => r.rideId === e.id);
  return {
    id: e.id,
    driverId: e.driverId,
    driver: {
      id: e.driverId,
      name: user?.name ?? "Driver",
      avatarUrl: user?.avatarUrl ?? null,
      rating: e.ratingCount > 0 ? e.rating : 4.5,
      ratingCount: e.ratingCount,
      ridesCompleted: ridesDone,
      memberSince: user?.createdAt ?? e.createdAt,
      verified: user?.phoneVerified ?? false,
      bio: null,
    },
    vehicle: vehicle ?? { id: e.vehicleId, make: "Personal", model: "Car", color: "-", plate: "-", type: "Car", ac: true },
    from: e.from,
    to: e.to,
    date: e.date,
    departureTime: e.departureTime,
    arrivalTime: e.arrivalTime,
    durationMinutes: e.durationMinutes,
    distanceKm: e.distanceKm,
    seatsTotal: e.seatsTotal,
    seatsAvailable: Math.max(e.seatsTotal - taken, 0),
    pricePerSeat: e.pricePerSeat,
    stops: e.stops,
    preferences: e.preferences,
    status: e.status,
    rating: e.ratingCount > 0 ? e.rating : 4.5,
    ratingCount: e.ratingCount,
    instantBooking: e.preferences.instantBooking,
    createdAt: e.createdAt,
  };
}

/** All rides departing on a date (templates running that weekday + one-offs). */
export function ridesOnDate(date: string): Ride[] {
  const db = ensureSeeded();
  const day = new Date(`${date}T00:00:00`).getDay();
  const out: Ride[] = [];
  for (const t of db.rideTemplates) {
    if (t.days.includes(day)) out.push(templateToRide(t, date));
  }
  for (const e of db.rides) {
    if (e.date === date && e.status !== "DRAFT") out.push(entityToRide(e, db));
  }
  return out;
}

/** Resolve a ride instance by id (+date for recurring templates). */
export function findRideInstance(rideId: string, date?: string): Ride | null {
  const db = ensureSeeded();
  const entity = db.rides.find((r) => r.id === rideId);
  if (entity) return entityToRide(entity, db);
  const template = db.rideTemplates.find((t) => t.id === rideId);
  if (template && date) return templateToRide(template, date);
  return null;
}

/** Underlying entity for ownership checks (templates belong to seed drivers). */
export function findEntity(rideId: string): RideEntity | null {
  return ensureSeeded().rides.find((r) => r.id === rideId) ?? null;
}

export function isTemplate(rideId: string): boolean {
  return ensureSeeded().rideTemplates.some((t) => t.id === rideId);
}

export function countSeatsTaken(rideId: string, date: string): number {
  const db = ensureSeeded();
  if (isTemplate(rideId)) return db.rideOccSeats.get(occKey(rideId, date)) ?? 0;
  const entity = findEntity(rideId);
  if (!entity) return 0;
  return db.rideBookings
    .filter((b) => b.rideId === rideId && ["ACCEPTED", "CONFIRMED", "PENDING"].includes(b.status))
    .reduce((sum, b) => sum + b.seats, 0);
}

export function takeOccSeats(rideId: string, date: string, seats: number): void {
  const db = ensureSeeded();
  const key = occKey(rideId, date);
  db.rideOccSeats.set(key, (db.rideOccSeats.get(key) ?? 0) + seats);
}

export function releaseOccSeats(rideId: string, date: string, seats: number): void {
  const db = ensureSeeded();
  const key = occKey(rideId, date);
  const cur = db.rideOccSeats.get(key) ?? 0;
  db.rideOccSeats.set(key, Math.max(cur - seats, 0));
}

export { stopsFor };
