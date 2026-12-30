import { ensureSeeded } from "@/server/db/seed";
import type { BusSchedule, BusSeat, SeatType } from "@/types";
import { addMinutesToTime, hhmmToMinutes } from "@/server/common/utils/datetime";
import { BUS_BOARDING_POINTS, BUS_DROPPING_POINTS } from "@/server/db/seed/buses";

/**
 * Bus repository — data access + deterministic seat inventory
 * materialization for a given departure date.
 */

/** Deterministic PRNG (mulberry32) seeded from a string. */
function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function occupancyKey(scheduleId: string, date: string): string {
  return `${scheduleId}::${date}`;
}

export function buildSeatMap(schedule: BusSchedule, date: string): BusSeat[] {
  const isSleeper = schedule.busType.includes("Sleeper");
  const cols: { key: string; type: SeatType }[] = isSleeper
    ? [
        { key: "L", type: "SLEEPER_LOWER" },
        { key: "M", type: "SLEEPER_LOWER" },
        { key: "U", type: "SLEEPER_UPPER" },
      ]
    : [
        { key: "A", type: "SEATER" },
        { key: "B", type: "SEATER" },
        { key: "C", type: "SEATER" },
        { key: "D", type: "SEATER" },
      ];
  const perRow = cols.length;
  const rows = Math.ceil(schedule.totalSeats / perRow);
  const seats: BusSeat[] = [];
  for (let r = 1; r <= rows; r++) {
    cols.forEach((c, ci) => {
      const number = `${r}${c.key}`;
      seats.push({
        id: `${schedule.id}-${number}`,
        row: r,
        column: ci,
        number,
        type: c.type,
        status: "AVAILABLE",
        forLadies: r === 1 && (ci === 0 || ci === perRow - 1),
        price: c.type === "SLEEPER_UPPER" ? schedule.fare - 50 : schedule.fare,
      });
    });
  }
  // Deterministic base occupancy for this departure.
  const rand = seededRandom(occupancyKey(schedule.id, date));
  const baseProbability = isSleeper ? 0.38 : 0.42;
  for (const s of seats) {
    if (rand() < baseProbability) s.status = "OCCUPIED";
  }
  // Seats taken by real bookings overlay the base pattern.
  const db = ensureSeeded();
  const booked = db.busOccupancy.get(occupancyKey(schedule.id, date)) ?? [];
  for (const s of seats) {
    if (booked.includes(s.id)) s.status = "OCCUPIED";
  }
  return seats;
}

export function seatsAvailable(schedule: BusSchedule, date: string): number {
  return buildSeatMap(schedule, date).filter((s) => s.status === "AVAILABLE").length;
}

export function searchSchedules(from: string, to: string) {
  const db = ensureSeeded();
  return db.busSchedules.filter(
    (s) =>
      s.from.toLowerCase() === from.toLowerCase() &&
      s.to.toLowerCase() === to.toLowerCase(),
  );
}

export function findSchedule(id: string): BusSchedule | undefined {
  return ensureSeeded().busSchedules.find((s) => s.id === id);
}

export function releaseSeats(scheduleId: string, date: string, seatIds: string[]): void {
  const db = ensureSeeded();
  const key = occupancyKey(scheduleId, date);
  const booked = db.busOccupancy.get(key) ?? [];
  db.busOccupancy.set(
    key,
    booked.filter((sid) => !seatIds.includes(sid)),
  );
}

export function takeSeats(scheduleId: string, date: string, seatIds: string[]): void {
  const db = ensureSeeded();
  const key = occupancyKey(scheduleId, date);
  const booked = db.busOccupancy.get(key) ?? [];
  db.busOccupancy.set(key, [...booked, ...seatIds]);
}

/** Boarding / dropping points with derived times. */
export function boardingPoints(schedule: BusSchedule): { id: string; name: string; address: string; time: string }[] {
  const custom = BUS_BOARDING_POINTS[schedule.id] ?? [
    { name: `${schedule.from} Central Bus Stand`, address: `${schedule.from} main bus terminus` },
    { name: `${schedule.from} City Center`, address: `Downtown pickup point, ${schedule.from}` },
  ];
  return custom.map((p, i) => ({
    id: `bp_${schedule.id}_${i}`,
    ...p,
    time: addMinutesToTime(schedule.departureTime, i * 15),
  }));
}

export function droppingPoints(schedule: BusSchedule): { id: string; name: string; address: string; time: string }[] {
  const custom = BUS_DROPPING_POINTS[schedule.id] ?? [
    { name: `${schedule.to} Main Drop`, address: `${schedule.to} central drop point` },
    { name: `${schedule.to} Bypass`, address: `Highway drop, ${schedule.to}` },
  ];
  const arrival = schedule.arrivalTime;
  return custom.map((p, i) => ({
    id: `dp_${schedule.id}_${i}`,
    ...p,
    time: i === 0 ? arrival : addMinutesToTime(arrival, hhmmToMinutes("00:15") * i),
  }));
}
