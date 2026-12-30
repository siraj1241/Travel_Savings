/**
 * Shared domain & API types — single source of truth used by the
 * server services and the frontend. All amounts are integers (INR).
 */

export type TravelMode = "BUS" | "TRAIN" | "FLIGHT" | "RIDE";

export type Role =
  | "USER"
  | "SUPER_ADMIN"
  | "ADMIN"
  | "OPERATIONS"
  | "SUPPORT"
  | "FINANCE";

export const ADMIN_ROLES: Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "OPERATIONS",
  "SUPPORT",
  "FINANCE",
];

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  emailVerified: boolean;
  phoneVerified: boolean;
  avatarUrl: string | null;
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
  createdAt: string;
}

export interface SavedTraveller {
  id: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  idType: string | null;
  idNumber: string | null;
  phone: string | null;
}

export interface Favourite {
  id: string;
  city: string;
  state: string;
  note: string | null;
}

/* ───────────────────────── Buses ───────────────────────── */

export interface BusOperatorInfo {
  id: string;
  name: string;
  rating: number;
  ratingCount: number;
}

export type BusClass = "SEATER" | "SLEEPER" | "SEMI_SLEEPER" | "AC" | "NON_AC";

export interface BusSchedule {
  id: string;
  operator: BusOperatorInfo;
  busType: string;
  busClass: BusClass;
  from: string;
  to: string;
  departureTime: string; // "22:30"
  arrivalTime: string; // "05:45" (next-day implied when earlier)
  durationMinutes: number;
  fare: number;
  seatsAvailable: number;
  totalSeats: number;
  amenities: string[];
  liveTracking: boolean;
  cancellationPolicy: string;
}

export type SeatStatus = "AVAILABLE" | "OCCUPIED" | "BLOCKED";
export type SeatType = "SEATER" | "SLEEPER_LOWER" | "SLEEPER_UPPER";

export interface BusSeat {
  id: string;
  row: number;
  column: number;
  number: string;
  type: SeatType;
  status: SeatStatus;
  forLadies: boolean;
  price: number;
}

export interface BusPoint {
  id: string;
  name: string;
  address: string;
  time: string;
}

export interface BusDetail extends BusSchedule {
  date: string;
  seats: BusSeat[];
  boardingPoints: BusPoint[];
  droppingPoints: BusPoint[];
}

/* ───────────────────────── Trains ───────────────────────── */

export type TrainAvailability = "AVAILABLE" | "RAC" | "WAITLIST" | "NOT_AVAILABLE";

export interface TrainClassInfo {
  code: string; // SL, 3A, 2A, 1A, CC
  name: string;
  fare: number;
  availability: TrainAvailability;
  availableSeats: number;
}

export interface TrainSchedule {
  id: string;
  number: string;
  name: string;
  from: string;
  to: string;
  fromCode: string;
  toCode: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  distanceKm?: number; // from the open dataset when available
  daysRunning: number[]; // [0..6] weekdays the train runs
  classes: TrainClassInfo[];
  pantry: boolean;
  onTimeRating: number;
  indicative: true; // availability is indicative until IRCTC-style provider confirms
}

export interface TrainDetail extends TrainSchedule {
  date: string;
  route: { code: string; name: string; arrival: string; departure: string; km: number }[];
}

/* ───────────────────────── Flights ───────────────────────── */

export interface FlightFare {
  base: number;
  taxes: number;
  total: number;
  seatsLeft: number;
}

export interface FlightSchedule {
  id: string;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  from: string;
  to: string;
  fromCode: string;
  toCode: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  via: string | null;
  cabinClasses: ("ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS")[];
  fare: Record<string, FlightFare>;
  seatsAvailable: boolean;
  baggage: { cabin: string; checkIn: string };
  seatSelectionSupported: boolean;
}

export type FlightSeatStatus = "AVAILABLE" | "OCCUPIED" | "PREMIUM";

export interface FlightSeat {
  id: string;
  row: number;
  col: string;
  number: string;
  status: FlightSeatStatus;
  extraFee: number;
  legroom: boolean;
  window: boolean;
}

export interface FlightDetail extends FlightSchedule {
  date: string;
  seats: FlightSeat[] | null;
}

/* ───────────────────────── Rides (carpooling) ───────────────────────── */

export type RideStatus = "DRAFT" | "PUBLISHED" | "FULL" | "CANCELLED" | "COMPLETED";
export type RideBookingStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED";

export interface RidePreferences {
  smoking: boolean;
  pets: boolean;
  music: boolean;
  chatty: "QUIET" | "NORMAL" | "CHATTY";
  luggage: "SMALL" | "MEDIUM" | "LARGE";
  maxBackpacksPerSeat: number;
  detour: number; // acceptable detour minutes
  instantBooking: boolean;
  additionalInstructions: string | null;
}

export interface RideStop {
  id: string;
  name: string;
  kind: "PICKUP" | "STOP" | "DROP" | "START" | "END";
  minutesFromStart: number;
}

export interface VehicleInfo {
  id: string;
  make: string;
  model: string;
  color: string;
  plate: string;
  type: string;
  ac: boolean;
}

export interface DriverSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  rating: number;
  ratingCount: number;
  ridesCompleted: number;
  memberSince: string;
  verified: boolean;
  bio: string | null;
}

export interface Ride {
  id: string;
  driverId: string;
  driver: DriverSummary;
  vehicle: VehicleInfo;
  from: string;
  to: string;
  date: string; // yyyy-MM-dd
  departureTime: string; // HH:mm
  arrivalTime: string; // HH:mm
  durationMinutes: number;
  distanceKm: number;
  seatsTotal: number;
  seatsAvailable: number;
  pricePerSeat: number;
  stops: RideStop[];
  preferences: RidePreferences;
  status: RideStatus;
  rating: number;
  ratingCount: number;
  instantBooking: boolean;
  createdAt: string;
}

export interface RideReview {
  id: string;
  rideId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface RideBooking {
  id: string;
  rideId: string;
  userId: string;
  passengerName: string;
  seats: number;
  message: string | null;
  status: RideBookingStatus;
  totalPrice: number;
  pickupPoint: string;
  dropPoint: string;
  createdAt: string;
}

/* ───────────────────────── Bookings (unified) ───────────────────────── */

export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "REJECTED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface Passenger {
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  seatNumber?: string;
  idType?: string | null;
  idNumber?: string | null;
  type?: "ADULT" | "CHILD";
}

export interface Booking {
  ref: string;
  userId: string;
  mode: TravelMode;
  itemId: string;
  /** For RIDE bookings: the linked carpool booking record. */
  rideBookingId?: string | null;
  title: string;
  from: string;
  to: string;
  travelDate: string;
  departureTime: string;
  arrivalTime: string;
  passengers: Passenger[];
  seatNumbers: string[];
  amount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  payableBy: string; // ISO date until seat hold expires
  cancelUntil: string | null;
  cancellationCharges: number;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  bookingRef: string;
  amount: number;
  method: string;
  status: "PENDING" | "PAID" | "FAILED";
  orderRef: string;
  createdAt: string;
}

export interface Refund {
  id: string;
  bookingRef: string;
  paymentId: string;
  amount: number;
  status: "PENDING" | "PROCESSED" | "FAILED";
  reason: string;
  createdAt: string;
}

/* ───────────────────────── Notifications / Messages / Chat ───────────────────────── */

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface RideMessage {
  id: string;
  bookingId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "USER" | "ASSISTANT";
  content: string;
  suggestions?: string[];
  createdAt: string;
}

export interface ChatSession {
  id: string;
  userId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

/* ───────────────────────── Misc ───────────────────────── */

export interface Complaint {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
}

export interface PayoutSummary {
  totalUsers: number;
  totalBookings: number;
  totalRevenue: number;
  activeRides: number;
  pendingBookings: number;
}

/* ───────────────────────── API envelopes ───────────────────────── */

export interface PaginationMeta {
  page: number;
  limit: number;
  offset: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta: PaginationMeta | null;
}
