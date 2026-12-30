import type { FlightSchedule, FlightDetail, FlightSeat } from "@/types";
import { NotFoundError, ConflictError } from "@/server/common/errors";
import { paginate } from "@/server/common/utils/core";
import { ensureSeeded } from "@/server/db/seed";

/**
 * Flight service — one-way & round-trip search, fare + baggage detail,
 * seat maps where the airline supports selection.
 */

function occupancyKey(flightId: string, date: string): string {
  return `${flightId}::${date}`;
}

export interface FlightSearchQuery {
  from: string;
  to: string;
  departDate: string;
  returnDate?: string;
  trip: "oneway" | "roundtrip";
  cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS";
  passengers: number;
  sort: "departure" | "price" | "duration" | "arrival";
  maxPrice?: number;
  stops: "all" | "nonstop" | "one";
  airline?: string;
  page: number;
  limit: number;
}

export function searchFlightsOneWay(q: FlightSearchQuery, date: string) {
  const db = ensureSeeded();
  let results = db.flightSchedules
    .filter(
      (f) =>
        f.from.toLowerCase() === q.from.toLowerCase() &&
        f.to.toLowerCase() === q.to.toLowerCase(),
    )
    .map((f) => {
      const seatsLeft = bookedCount(f.id, date);
      const fare = f.fare[q.cabin] ?? f.fare.ECONOMY;
      return {
        ...f,
        fare: { ...f.fare, [q.cabin]: { ...fare, seatsLeft: Math.max(fare.seatsLeft - seatsLeft, 0) } },
      };
    });

  if (q.stops === "nonstop") results = results.filter((f) => f.stops === 0);
  if (q.stops === "one") results = results.filter((f) => f.stops <= 1);
  if (q.airline) results = results.filter((f) => f.airline.toLowerCase().includes(q.airline!.toLowerCase()));
  if (q.maxPrice !== undefined) {
    const max = q.maxPrice;
    results = results.filter((f) => (f.fare[q.cabin]?.total ?? 0) <= max);
  }

  results = results.filter((f) => (f.fare[q.cabin]?.seatsLeft ?? 0) >= q.passengers);

  results.sort((a, b) => {
    switch (q.sort) {
      case "departure":
        return a.departureTime.localeCompare(b.departureTime);
      case "duration":
        return a.durationMinutes - b.durationMinutes;
      case "arrival":
        return a.arrivalTime.localeCompare(b.arrivalTime);
      default:
        return (a.fare[q.cabin]?.total ?? 0) - (b.fare[q.cabin]?.total ?? 0);
    }
  });

  return paginate(results, q.page, q.limit);
}

export function searchFlights(q: FlightSearchQuery) {
  const departures = searchFlightsOneWay(q, q.departDate);
  const returns =
    q.trip === "roundtrip" && q.returnDate ? searchFlightsOneWay({ ...q, from: q.to, to: q.from }, q.returnDate) : null;
  return { departures, returns };
}

function bookedCount(flightId: string, date: string): number {
  const db = ensureSeeded();
  return db.flightOccupancy.get(occupancyKey(flightId, date))?.length ?? 0;
}

export function buildFlightSeatMap(f: FlightSchedule, date: string, cabin: string): FlightSeat[] {
  const db = ensureSeeded();
  const booked = db.flightOccupancy.get(occupancyKey(f.id, date)) ?? [];
  const cols = ["A", "B", "C", "D", "E", "F"];
  const seats: FlightSeat[] = [];
  for (let row = 1; row <= 25; row++) {
    for (const col of cols) {
      const number = `${row}${col}`;
      const premium = row <= 4 || ["A", "F"].includes(col);
      seats.push({
        id: number,
        row,
        col,
        number,
        status: "AVAILABLE",
        extraFee: premium ? (cabin === "BUSINESS" ? 0 : 450) : row > 12 ? 199 : 0,
        legroom: row === 12 || row === 1,
        window: col === "A" || col === "F",
      });
    }
  }
  // Deterministic occupancy ~35% for this departure.
  const seed = occupancyKey(f.id, date);
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  const rand = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (const s of seats) {
    const isPremium = s.extraFee > 0;
    if (rand() < (isPremium ? 0.5 : 0.35)) s.status = "OCCUPIED";
    if (isPremium) s.status = s.status === "OCCUPIED" ? "OCCUPIED" : "PREMIUM";
    if (booked.includes(s.number)) s.status = "OCCUPIED";
  }
  return seats;
}

export function getFlightDetail(flightId: string, date: string, cabin: string): FlightDetail {
  const db = ensureSeeded();
  const f = db.flightSchedules.find((x) => x.id === flightId);
  if (!f) throw new NotFoundError("Flight not found");
  const seats = f.seatSelectionSupported ? buildFlightSeatMap(f, date, cabin) : null;
  return { ...f, date, seats };
}

export function reserveFlightSeats(flightId: string, date: string, seatNumbers: string[]) {
  const db = ensureSeeded();
  const f = db.flightSchedules.find((x) => x.id === flightId);
  if (!f) throw new NotFoundError("Flight not found");
  if (!f.seatSelectionSupported) return { flight: f, seatFee: 0 };
  const seats = buildFlightSeatMap(f, date, "ECONOMY");
  let fee = 0;
  for (const number of seatNumbers) {
    const seat = seats.find((s) => s.number === number);
    if (!seat) throw new ConflictError(`Seat ${number} does not exist on this aircraft`);
    if (seat.status === "OCCUPIED") throw new ConflictError(`Seat ${number} was just taken — pick another`);
    fee += seat.extraFee;
  }
  const key = occupancyKey(flightId, date);
  db.flightOccupancy.set(key, [...(db.flightOccupancy.get(key) ?? []), ...seatNumbers]);
  return { flight: f, seatFee: fee };
}

export function releaseFlightSeats(flightId: string, date: string, seatNumbers: string[]) {
  const db = ensureSeeded();
  const key = occupancyKey(flightId, date);
  const booked = db.flightOccupancy.get(key);
  if (!booked) return;
  db.flightOccupancy.set(
    key,
    booked.filter((n) => !seatNumbers.includes(n)),
  );
}
