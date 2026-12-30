import { addMinutes, differenceInMinutes, format, parseISO } from "date-fns";

/** Time helpers for schedules stored as "HH:mm" strings. */

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function dateAhead(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return format(d, "yyyy-MM-dd");
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function addMinutesToTime(hhmm: string, minutes: number): string {
  const total = hhmmToMinutes(hhmm) + minutes;
  const wrapped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Arrival minus departure; handles overnight (arrival next day). */
export function travelDurationMinutes(dep: string, arr: string): number {
  let diff = hhmmToMinutes(arr) - hhmmToMinutes(dep);
  if (diff < 0) diff += 1440;
  return diff;
}

export function durationLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function prettyDate(iso: string): string {
  try {
    return format(parseISO(iso), "EEE, d MMM yyyy");
  } catch {
    return iso;
  }
}

export function prettyDateTime(iso: string): string {
  try {
    return format(parseISO(iso), "d MMM yyyy, h:mm a");
  } catch {
    return iso;
  }
}

export function isPastISO(iso: string): boolean {
  return parseISO(iso).getTime() < Date.now();
}

export function minutesUntil(iso: string): number {
  return differenceInMinutes(parseISO(iso), new Date(), { roundingMethod: "floor" });
}

export { addMinutes };
