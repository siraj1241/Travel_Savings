/**
 * In-memory data store — repository-layer backing for the API.
 *
 * The store is a singleton attached to `globalThis` so it survives
 * dev hot-reloads and warm serverless invocations. All services access
 * data exclusively through repositories, which makes swapping this
 * for the Prisma/PostgreSQL implementation a single-layer change
 * (see prisma/schema.prisma for the relational schema this maps to).
 *
 * NOTE: data is per-runtime — serverless instances do not share state.
 * It powers the demo/development experience; production deployments
 * should set DATABASE_URL and use the Prisma repository instead.
 */

import type {
  AppNotification,
  Booking,
  BusSchedule,
  ChatMessage,
  ChatSession,
  Complaint,
  Favourite,
  FlightSchedule,
  Passenger,
  Payment,
  Refund,
  RideBooking,
  RideMessage,
  RideReview,
  RideStatus,
  RidePreferences,
  RideStop,
  SavedTraveller,
  TrainSchedule,
  User,
  VehicleInfo,
  DriverSummary,
} from "@/types";

export interface DbUser extends User {
  passwordHash: string;
  phoneOtp?: string;
}

/** Recurring ride template — seed rides run on given weekdays. */
export interface RideTemplate {
  id: string;
  driver: DriverSummary;
  vehicle: VehicleInfo;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  distanceKm: number;
  seatsTotal: number;
  pricePerSeat: number;
  stops: RideStop[];
  preferences: RidePreferences;
  days: number[]; // weekdays the recurring ride runs (0=Sunday)
  rating: number;
  ratingCount: number;
}

/** User-published, one-off ride. */
export interface RideEntity {
  id: string;
  driverId: string;
  from: string;
  to: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  distanceKm: number;
  seatsTotal: number;
  pricePerSeat: number;
  stops: RideStop[];
  preferences: RidePreferences;
  status: RideStatus;
  rating: number;
  ratingCount: number;
  createdAt: string;
  vehicleId: string;
}

export interface DbRideBooking extends RideBooking {
  driverId: string;
  /** Travel date of the booked occurrence — drives seat release keys. */
  date: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  action: string;
  detail: string;
  at: string;
}

export interface Db {
  users: DbUser[];
  refreshTokens: { id: string; userId: string; tokenHash: string; expiresAt: string; revokedAt: string | null }[];
  otps: { id: string; userId: string; codeHash: string; purpose: string; expiresAt: string; consumedAt: string | null }[];
  passwordResets: { id: string; userId: string; tokenHash: string; expiresAt: string; usedAt: string | null }[];
  loginAttempts: Map<string, { count: number; until: string }>;

  vehicles: VehicleInfo[];
  rideTemplates: RideTemplate[];
  rides: RideEntity[];
  rideBookings: DbRideBooking[];
  rideMessages: RideMessage[];
  reviews: RideReview[];
  /** seat occupancy per recurring ride occurrence: key `${templateId}::${date}` */
  rideOccSeats: Map<string, number>;

  busSchedules: BusSchedule[];
  /** occupied seat ids per departure: key `${scheduleId}::${date}` */
  busOccupancy: Map<string, string[]>;

  trainSchedules: TrainSchedule[];
  /** seats booked per class per departure: key `${trainId}::${date}` → { [classCode]: number } */
  trainOccupancy: Map<string, Record<string, number>>;

  flightSchedules: FlightSchedule[];
  /** occupied seat numbers per departure: key `${flightId}::${date}` */
  flightOccupancy: Map<string, string[]>;

  bookings: Booking[];
  payments: Payment[];
  refunds: Refund[];
  idempotencyKeys: Map<string, string>; // key → booking ref (already-processed responses)

  notifications: AppNotification[];
  savedTravellers: SavedTraveller[];
  favourites: Favourite[];
  chatSessions: ChatSession[];
  chatMessages: ChatMessage[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
  processedWebhooks: Set<string>;

  /* Open-data inventory sync (buses/trains/flights fetched from open APIs) */
  inventorySource: string | null;
  inventorySyncedAt: string | null;
  geoCities: string[];
  geoStations: { code: string; name: string; city: string }[];
  geoAirports: { code: string; name: string; city: string }[];

  /* Biometric (WebAuthn) credentials + challenges */
  webauthnCredentials: {
    id: string;
    userId: string;
    publicKey: string; // base64url
    counter: number;
    transports: string[];
    deviceType: string;
    backedUp: boolean;
    label: string;
    createdAt: string;
  }[];
  webauthnChallenges: Map<string, { purpose: "register" | "login"; userId: string | null; expiresAt: string }>;

  seededAt: string;
}

let store: Db | null = null;

/** Get (or lazily create) the singleton store. */
export function getStore(): Db {
  const g = globalThis as typeof globalThis & { __travelSaverDb?: Db };
  if (g.__travelSaverDb) return g.__travelSaverDb;
  store = store ?? createEmptyStore();
  g.__travelSaverDb = store;
  return store;
}

export function createEmptyStore(): Db {
  return {
    users: [],
    refreshTokens: [],
    otps: [],
    passwordResets: [],
    loginAttempts: new Map(),
    vehicles: [],
    rideTemplates: [],
    rides: [],
    rideBookings: [],
    rideMessages: [],
    reviews: [],
    rideOccSeats: new Map(),
    busSchedules: [],
    busOccupancy: new Map(),
    trainSchedules: [],
    trainOccupancy: new Map(),
    flightSchedules: [],
    flightOccupancy: new Map(),
    bookings: [],
    payments: [],
    refunds: [],
    idempotencyKeys: new Map(),
    notifications: [],
    savedTravellers: [],
    favourites: [],
    chatSessions: [],
    chatMessages: [],
    complaints: [],
    auditLogs: [],
    processedWebhooks: new Set(),
    inventorySource: null,
    inventorySyncedAt: null,
    geoCities: [],
    geoStations: [],
    geoAirports: [],
    webauthnCredentials: [],
    webauthnChallenges: new Map(),
    seededAt: new Date().toISOString(),
  };
}

export type { Passenger };
