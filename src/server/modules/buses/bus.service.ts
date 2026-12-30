import type { BusSchedule, BusDetail } from "@/types";
import { NotFoundError, ConflictError } from "@/server/common/errors";
import { paginate } from "@/server/common/utils/core";
import { ensureSeeded } from "@/server/db/seed";
import * as repo from "./bus.repository";

/**
 * Bus service — search with filters, detail views with live seat
 * availability. Bookings themselves are coordinated by the booking
 * module so bus/train/flight/ride share one lifecycle.
 */

export interface BusSearchQuery {
  from: string;
  to: string;
  date: string;
  passengers: number;
  sort: "departure" | "price" | "duration" | "rating";
  minPrice?: number;
  maxPrice?: number;
  timeSlot?: "morning" | "afternoon" | "evening" | "night";
  busClass?: BusSchedule["busClass"];
  page: number;
  limit: number;
}

const SLOT_RANGES: Record<string, [number, number]> = {
  morning: [6 * 60, 12 * 60],
  afternoon: [12 * 60, 18 * 60],
  evening: [18 * 60, 23 * 60 + 59],
  night: [0, 6 * 60],
};

export function searchBuses(q: BusSearchQuery) {
  let results = repo.searchSchedules(q.from, q.to).map((s) => ({
    ...s,
    seatsAvailable: repo.seatsAvailable(s, q.date),
  }));

  results = results.filter((s) => s.seatsAvailable >= q.passengers);
  if (q.busClass) results = results.filter((s) => s.busClass === q.busClass);
  if (q.minPrice !== undefined) results = results.filter((s) => s.fare >= q.minPrice!);
  if (q.maxPrice !== undefined) results = results.filter((s) => s.fare <= q.maxPrice!);
  if (q.timeSlot) {
    const [start, end] = SLOT_RANGES[q.timeSlot];
    results = results.filter((s) => {
      const t = Number(s.departureTime.slice(0, 2)) * 60 + Number(s.departureTime.slice(3, 5));
      return t >= start && t <= end;
    });
  }

  results.sort((a, b) => {
    switch (q.sort) {
      case "price":
        return a.fare - b.fare;
      case "duration":
        return a.durationMinutes - b.durationMinutes;
      case "rating":
        return b.operator.rating - a.operator.rating;
      default: {
        const ta = a.departureTime;
        const tb = b.departureTime;
        return ta.localeCompare(tb);
      }
    }
  });

  return paginate(results, q.page, q.limit);
}

export function getBusDetail(scheduleId: string, date: string): BusDetail {
  const schedule = repo.findSchedule(scheduleId);
  if (!schedule) throw new NotFoundError("Bus not found for this route");
  const seats = repo.buildSeatMap(schedule, date);
  return {
    ...schedule,
    seatsAvailable: seats.filter((s) => s.status === "AVAILABLE").length,
    date,
    seats,
    boardingPoints: repo.boardingPoints(schedule),
    droppingPoints: repo.droppingPoints(schedule),
  };
}

/** Guard used by the booking module before reserving seats. */
export function reserveBusSeats(scheduleId: string, date: string, seatIds: string[], passengers: number) {
  const schedule = repo.findSchedule(scheduleId);
  if (!schedule) throw new NotFoundError("Bus not found");
  if (seatIds.length !== passengers) {
    throw new ConflictError(`Select exactly ${passengers} seat(s) for ${passengers} passenger(s)`);
  }
  const seats = repo.buildSeatMap(schedule, date);
  for (const seatId of seatIds) {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat) throw new ConflictError(`Seat ${seatId} does not exist on this bus`);
    if (seat.status === "OCCUPIED") throw new ConflictError(`Seat ${seat.number} was just taken — please pick another`);
  }
  repo.takeSeats(scheduleId, date, seatIds);
  return {
    schedule,
    amount: seatIds.reduce(
      (sum, id) => sum + (seats.find((s) => s.id === id)?.price ?? schedule.fare),
      0,
    ),
    seatNumbers: seatIds.map((id) => seats.find((s) => s.id === id)!.number),
  };
}

export function listOperators() {
  const dbOperators = new Map<string, { id: string; name: string; rating: number; ratingCount: number; buses: number }>();
  const { busSchedules } = ensureSeeded();
  for (const s of busSchedules as BusSchedule[]) {
    const existing = dbOperators.get(s.operator.id);
    if (existing) existing.buses += 1;
    else dbOperators.set(s.operator.id, { ...s.operator, buses: 1 });
  }
  return [...dbOperators.values()];
}

export { repo };
