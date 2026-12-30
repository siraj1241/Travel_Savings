/** Client-side display formatting helpers. */

/**
 * Meel display names — the reference UI uses the modern city spellings
 * (Bengaluru, Mysuru, Chennai…) while the open-data inventory keeps its
 * source spellings. Map for display only; searches accept both.
 */
const CITY_DISPLAY: Record<string, string> = {
  Bangalore: "Bengaluru",
  Mysore: "Mysuru",
  Madras: "Chennai",
  Bombay: "Mumbai",
  Calcutta: "Kolkata",
  Trichy: "Tiruchirappalli",
  Pondicherry: "Puducherry",
  Vizag: "Visakhapatnam",
  Trivandrum: "Thiruvananthapuram",
  Calicut: "Kozhikode",
};

export function cityDisplay(city: string): string {
  return CITY_DISPLAY[city] ?? city;
}

export function inr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function durationLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function prettyDate(iso: string): string {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function prettyTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function prettyDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function dateAhead(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayOffsetLabel(iso: string): string {
  const diff = Math.round(
    (new Date(`${iso}T00:00:00`).getTime() - new Date(new Date().toISOString().slice(0, 10) + "T00:00:00").getTime()) / 86_400_000,
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return prettyDate(iso);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function modeLabel(mode: string): string {
  switch (mode) {
    case "BUS":
      return "Bus";
    case "TRAIN":
      return "Train";
    case "FLIGHT":
      return "Flight";
    case "RIDE":
      return "Carpool";
    default:
      return mode;
  }
}

export const MODE_ICON: Record<string, string> = {
  BUS: "Bus",
  TRAIN: "TrainFront",
  FLIGHT: "Plane",
  RIDE: "Car",
};
