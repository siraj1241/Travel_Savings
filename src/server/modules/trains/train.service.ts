import type { TrainSchedule, TrainDetail } from "@/types";
import { NotFoundError, ConflictError } from "@/server/common/errors";
import { paginate } from "@/server/common/utils/core";
import { ensureSeeded } from "@/server/db/seed";
import { TRAIN_ROUTES } from "@/server/db/seed/trains";
import { dateAhead } from "@/server/common/utils/datetime";

/**
 * Train service. IMPORTANT: seat availability here is *indicative* —
 * it mirrors what an IRCTC-style provider returns and is clearly
 * labelled as such in every API response. A confirmed booking only
 * creates a PENDING ticket until a real railway provider confirms it
 * (see integrations/travel-providers notes in the README).
 */

export function occupancyKey(trainId: string, date: string): string {
  return `${trainId}::${date}`;
}

export interface TrainSearchQuery {
  from: string;
  to: string;
  date: string;
  class: string;
  passengers: number;
  sort: "departure" | "duration" | "price" | "ontime";
  page: number;
  limit: number;
}

export function searchTrains(q: TrainSearchQuery) {
  const db = ensureSeeded();
  const dayOfWeek = new Date(`${q.date}T00:00:00`).getDay();

  let results = db.trainSchedules
    .filter(
      (t) =>
        t.from.toLowerCase() === q.from.toLowerCase() &&
        t.to.toLowerCase() === q.to.toLowerCase() &&
        t.daysRunning.includes(dayOfWeek),
    )
    .map((t) => withDateAvailability(t, q.date));

  if (q.class !== "ALL") {
    results = results.filter((t) => t.classes.some((c) => c.code === q.class));
  }

  results = results.filter((t) =>
    t.classes.some((c) => c.availableSeats >= q.passengers || c.availability === "RAC" || c.availability === "WAITLIST"),
  );

  results.sort((a, b) => {
    switch (q.sort) {
      case "duration":
        return a.durationMinutes - b.durationMinutes;
      case "ontime":
        return b.onTimeRating - a.onTimeRating;
      case "price":
        return (a.classes[0]?.fare ?? 0) - (b.classes[0]?.fare ?? 0);
      default:
        return a.departureTime.localeCompare(b.departureTime);
    }
  });

  return paginate(results, q.page, q.limit);
}

/** Overlay booked counts for the departure date onto class info. */
export function withDateAvailability(t: TrainSchedule, date: string): TrainSchedule {
  const db = ensureSeeded();
  const booked = db.trainOccupancy.get(occupancyKey(t.id, date)) ?? {};
  return {
    ...t,
    classes: t.classes.map((c) => {
      const used = booked[c.code] ?? 0;
      const left = Math.max(c.availableSeats - used, 0);
      return {
        ...c,
        availableSeats: left,
        availability: left === 0 ? (c.availability === "AVAILABLE" ? "WAITLIST" : c.availability) : c.availability,
      };
    }),
  };
}

export function getTrainDetail(trainId: string, date: string): TrainDetail {
  const db = ensureSeeded();
  const t = db.trainSchedules.find((x) => x.id === trainId);
  if (!t) throw new NotFoundError("Train not found");
  const route = TRAIN_ROUTES[trainId] ?? [
    { code: t.fromCode, name: `${t.from} Jn`, arrival: "-", departure: t.departureTime, km: 0 },
    { code: t.toCode, name: `${t.to} Jn`, arrival: t.arrivalTime, departure: "-", km: 360 },
  ];
  return { ...withDateAvailability(t, date), date, route };
}

/** Reserve class quota for a booking (used by the booking module). */
export function reserveTrainSeats(trainId: string, date: string, classCode: string, count: number) {
  const db = ensureSeeded();
  const t = db.trainSchedules.find((x) => x.id === trainId);
  if (!t) throw new NotFoundError("Train not found");
  const cls = withDateAvailability(t, date).classes.find((c) => c.code === classCode);
  if (!cls) throw new ConflictError(`Class ${classCode} is not available on this train`);

  const allowWaitlist = cls.availability === "RAC" || cls.availability === "WAITLIST";
  if (cls.availableSeats < count && !allowWaitlist) {
    throw new ConflictError(`Only ${cls.availableSeats} seat(s) left in ${cls.name}`);
  }
  if (cls.availability === "NOT_AVAILABLE") {
    throw new ConflictError(`${cls.name} is full for this date`);
  }

  const key = occupancyKey(trainId, date);
  const booked = db.trainOccupancy.get(key) ?? {};
  booked[classCode] = (booked[classCode] ?? 0) + count;
  db.trainOccupancy.set(key, booked);

  return {
    train: t,
    amount: cls.fare * count,
    ticketType: cls.availability === "AVAILABLE" ? "CNF" : cls.availability === "RAC" ? "RAC" : "WL",
    coachHint: `${classCode} coach · seat nos. allotted at charting`,
  };
}

export function releaseTrainSeats(trainId: string, date: string, classCode: string, count: number) {
  const db = ensureSeeded();
  const key = occupancyKey(trainId, date);
  const booked = db.trainOccupancy.get(key);
  if (!booked) return;
  booked[classCode] = Math.max((booked[classCode] ?? 0) - count, 0);
  db.trainOccupancy.set(key, booked);
}

/** Upcoming dates on which the route has trains (for search suggestions). */
export function popularTrainDates(): string[] {
  return [dateAhead(1), dateAhead(2), dateAhead(3)];
}
