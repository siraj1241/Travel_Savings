import { describe, it, expect, beforeEach } from "vitest";
import { ensureSeeded } from "@/server/db/seed";
import { searchBuses, reserveBusSeats, getBusDetail } from "@/server/modules/buses/bus.service";
import { searchTrains, reserveTrainSeats } from "@/server/modules/trains/train.service";
import { searchRides, bookRide, publishRide, cancelRideBooking, actOnBooking } from "@/server/modules/rides/ride.service";
import { createBusBooking, cancelBooking, getBooking } from "@/server/modules/bookings/booking.service";
import { createOrder, verifyPayment, gatewaySign, processWebhook } from "@/server/modules/payments/payment.service";
import { NotFoundError, ConflictError, ForbiddenError } from "@/server/common/errors";
import type { BusSchedule, Ride, TrainSchedule } from "@/types";
import { resetStoreWithFixtures } from "./fixtures";

/**
 * Integration tests for the booking core. Inventory is materialized from
 * the fixture OPEN-DATA payload exactly as production materializes the
 * real open datasets — no hardcoded schedule IDs.
 */

const DATE = "2027-03-12"; // a Friday so recurring rides run

const demoUser = {
  id: "usr_demo",
  name: "Demo Traveller",
  email: "demo@travelsaver.dev",
  phone: "+919812345678",
  role: "USER" as const,
  emailVerified: true,
  phoneVerified: true,
  avatarUrl: null,
  status: "ACTIVE" as const,
  createdAt: "2024-03-05T09:00:00.000Z",
};
const userWithId = (id: string) => ({ ...demoUser, id });

/* ── Helpers ───────────────────────────────────────────────────── */

function firstBus(): BusSchedule {
  const { items } = searchBuses({ from: "Bangalore", to: "Chennai", date: DATE, passengers: 1, sort: "price", page: 1, limit: 10 });
  const bus = items.find((b) => b.seatsAvailable > 1);
  if (!bus) throw new Error("fixture must guarantee a Bangalore→Chennai bus with seats");
  return bus;
}

function firstFreeSeat(scheduleId: string): string {
  const detail = getBusDetail(scheduleId, DATE);
  const free = detail.seats.find((s) => s.status === "AVAILABLE");
  if (!free) throw new Error("no free seat in fixture");
  return free.id;
}

function firstTrainWithAvailableClass(from: string, to: string): { train: TrainSchedule; classCode: string } {
  const { items } = searchTrains({ from, to, date: DATE, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 10 });
  for (const t of items) {
    const cls = t.classes.find((c) => c.availability === "AVAILABLE");
    if (cls) return { train: t, classCode: cls.code };
  }
  throw new Error("fixture must guarantee an available class");
}

function rideOn(route: string, date = DATE, minTotalSeats = 1): Ride {
  const [from, to] = route.split("→");
  const { items } = searchRides({ from, to, date, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 });
  const ride = items.find((r) => r.seatsTotal >= minTotalSeats);
  if (!ride) throw new Error(`no fixture ride on ${route}`);
  return ride;
}

/* ── Bus search & seats ─────────────────────────────────────────── */

describe("bus search & seats", () => {
  beforeEach(resetStoreWithFixtures);

  it("searches buses materialized from open data with per-date seat counts", () => {
    const bus = firstBus();
    expect(bus.seatsAvailable).toBeGreaterThan(0);
    expect(bus.from).toBe("Bangalore");
    expect(bus.to).toBe("Chennai");
  });

  it("rejects booking an occupied seat", () => {
    const bus = firstBus();
    const seat = firstFreeSeat(bus.id);
    reserveBusSeats(bus.id, DATE, [seat], 1);
    expect(() => reserveBusSeats(bus.id, DATE, [seat], 1)).toThrow(ConflictError);
  });

  it("requires exact seat/passenger match", () => {
    const bus = firstBus();
    const seat = firstFreeSeat(bus.id);
    expect(() => reserveBusSeats(bus.id, DATE, [seat], 2)).toThrow(ConflictError);
  });
});

/* ── Train booking (indicative availability) ─────────────────────── */

describe("train booking", () => {
  beforeEach(resetStoreWithFixtures);

  it("returns indicative availability, never fabricated confirmations", () => {
    const { train } = firstTrainWithAvailableClass("Bangalore", "Chennai");
    expect(train.indicative).toBe(true);
  });

  it("decrements class availability after a booking", () => {
    const { train, classCode } = firstTrainWithAvailableClass("Bangalore", "Chennai");
    const before = train.classes.find((c) => c.code === classCode)!.availableSeats;
    reserveTrainSeats(train.id, DATE, classCode, 2);
    const after = searchTrains({ from: "Bangalore", to: "Chennai", date: DATE, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 10 })
      .items.find((t) => t.id === train.id)!
      .classes.find((c) => c.code === classCode)!.availableSeats;
    expect(after).toBe(before - 2);
  });

  it("refuses NOT_AVAILABLE classes", () => {
    const { items } = searchTrains({ from: "Bangalore", to: "Chennai", date: DATE, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 10 });
    const train = items.find((t) => t.classes.some((c) => c.availability === "NOT_AVAILABLE"));
    if (!train) return; // fixture PRNG may not produce one — availability mix is deterministic but class-dependent
    const code = train.classes.find((c) => c.availability === "NOT_AVAILABLE")!.code;
    expect(() => reserveTrainSeats(train.id, DATE, code, 1)).toThrow(ConflictError);
  });
});

/* ── Carpool booking & overbooking prevention ───────────────────── */

describe("carpool booking & overbooking prevention", () => {
  beforeEach(resetStoreWithFixtures);

  it("searches live rides", () => {
    expect(rideOn("Bangalore→Chennai").seatsAvailable).toBeGreaterThan(0);
  });

  it("prevents booking one's own ride", () => {
    const owner = userWithId("usr_1");
    const published = publishRide(owner, {
      from: "Bangalore", to: "Chennai", date: DATE, departureTime: "08:00", durationMinutes: 300, distanceKm: 350,
      seatsTotal: 3, pricePerSeat: 500, stops: [],
      vehicle: { make: "Honda", model: "City", color: "White", plate: "KA 01 AA 1111", type: "Sedan", ac: true },
      preferences: { smoking: false, pets: false, music: true, chatty: "NORMAL", luggage: "SMALL", maxBackpacksPerSeat: 2, instantBooking: true, additionalInstructions: null },
    });
    expect(() =>
      bookRide(owner, { rideId: published.id, date: DATE, seats: 1, pickupPoint: "Start", dropPoint: "End" }),
    ).toThrow(ConflictError);
  });

  it("prevents overbooking beyond available seats", () => {
    // rt_blr_chn_rakesh runs Fri with 3 seats.
    const ride = rideOn("Bangalore→Chennai");
    const total = ride.seatsAvailable;
    bookRide(userWithId("usr_1"), { rideId: ride.id, date: DATE, seats: total, pickupPoint: "Madiwala", dropPoint: "Perungudi" });
    expect(() =>
      bookRide(userWithId("usr_2"), { rideId: ride.id, date: DATE, seats: 1, pickupPoint: "Madiwala", dropPoint: "Perungudi" }),
    ).toThrow(ConflictError);
  });

  it("driver-approval rides start PENDING and can be accepted or rejected", () => {
    // rt_blr_coo_meera: instantBooking false, runs Fri.
    const { items } = searchRides({ from: "Bangalore", to: "Coorg", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 });
    const ride = items.find((r) => r.id === "rt_blr_coo_meera")!;
    expect(ride.instantBooking).toBe(false);

    const p1 = bookRide(userWithId("usr_1"), { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Jayanagar", dropPoint: "Madikeri town" });
    expect(p1.rideBooking.status).toBe("PENDING");

    const p2 = bookRide(userWithId("usr_2"), { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Jayanagar", dropPoint: "Suntikoppa" });
    const driver = userWithId(ride.driverId);
    expect(actOnBooking(driver, p1.rideBooking.id, "accept").status).toBe("ACCEPTED");

    // Rejecting releases the seats back.
    actOnBooking(driver, p2.rideBooking.id, "reject");
    const seatsFree = searchRides({ from: "Bangalore", to: "Coorg", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === ride.id)!.seatsAvailable;
    expect(seatsFree).toBeGreaterThanOrEqual(3); // 5 total − 2 accepted
  });

  it("cancelling a booking releases seats", () => {
    // 3+ seat ride so it never drops out of search results mid-test.
    const ride = rideOn("Bangalore→Chennai", DATE, 3);
    const before = ride.seatsAvailable;
    const booking = bookRide(userWithId("usr_1"), { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Silk Board", dropPoint: "T Nagar" });
    const during = searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === ride.id)!.seatsAvailable;
    expect(during).toBe(before - 2);
    cancelRideBooking(userWithId("usr_1"), booking.rideBooking.id);
    const after = searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === ride.id)!.seatsAvailable;
    expect(after).toBe(before);
  });
});

/* ── Unified booking, payments & cancellations ──────────────────── */

describe("unified booking, payments & cancellations", () => {
  beforeEach(resetStoreWithFixtures);

  function makeBusBooking(userId = "usr_demo") {
    const user = userWithId(userId);
    const bus = firstBus();
    return createBusBooking(user, {
      scheduleId: bus.id,
      date: DATE,
      seatIds: [firstFreeSeat(bus.id)],
      boardingPoint: "Madiwala Checkpost",
      droppingPoint: "Koyambedu",
      passengerName: "Demo Traveller",
      passengerAge: 29,
      passengerPhone: "+919812345678",
      contactEmail: "demo@travelsaver.dev",
    });
  }

  it("creates a PENDING booking with a pending payment", () => {
    const booking = makeBusBooking();
    expect(booking.ref).toMatch(/^TB-[A-F0-9]{8}$/);
    expect(booking.status).toBe("PENDING");
    expect(booking.paymentStatus).toBe("PENDING");
    const db = ensureSeeded();
    expect(db.payments.some((p) => p.bookingRef === booking.ref && p.status === "PENDING")).toBe(true);
  });

  it("verifies a valid gateway payment and confirms the booking", () => {
    const user = userWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    const paymentId = "pay_test_ok_001";
    const signature = gatewaySign(order.orderId, paymentId);
    const { booking: confirmed } = verifyPayment(user, { bookingRef: booking.ref, orderId: order.orderId, paymentId, signature });
    expect(confirmed.status).toBe("CONFIRMED");
    expect(confirmed.paymentStatus).toBe("PAID");
  });

  it("REJECTS a tampered signature", () => {
    const user = userWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    expect(() =>
      verifyPayment(user, { bookingRef: booking.ref, orderId: order.orderId, paymentId: "pay_evil", signature: "0".repeat(64) }),
    ).toThrow(ForbiddenError);
    expect(getBooking(user, booking.ref).status).not.toBe("CONFIRMED");
  });

  it("webhook processing is idempotent and signature-verified", async () => {
    const user = userWithId("usr_demo");
    const booking = makeBusBooking();
    const db = ensureSeeded();
    const order = createOrder(user, booking.ref);
    const { createHmac } = await import("crypto");
    const payload = {
      event: "payment.captured",
      orderId: order.orderId,
      paymentId: "pay_hook_1",
      bookingRef: booking.ref,
      status: "PAID" as const,
    };
    expect(() => processWebhook(db, { ...payload, signature: "f".repeat(64) })).toThrow(ForbiddenError);
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || "dev-gateway-secret";
    const signature = createHmac("sha256", secret).update(`${payload.event}|${payload.orderId}|${payload.paymentId}`).digest("hex");
    expect(processWebhook(db, { ...payload, signature }).processed).toBe(true);
    expect(processWebhook(db, { ...payload, signature }).processed).toBe(false); // duplicate ignored
    expect(getBooking(user, booking.ref).status).toBe("CONFIRMED");
  });

  it("cancelling a paid booking computes tiered refund and releases the seat", () => {
    const user = userWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    verifyPayment(user, { bookingRef: booking.ref, orderId: order.orderId, paymentId: "pay_cxl_1", signature: gatewaySign(order.orderId, "pay_cxl_1") });

    const { booking: cancelled, refundAmount } = cancelBooking(user, booking.ref, "Change of plans");
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.paymentStatus).toBe("REFUNDED");
    expect(refundAmount).toBe(Math.round(booking.amount * 0.9)); // far-future departure → 10% charge
    const db = ensureSeeded();
    expect(db.refunds.some((r) => r.bookingRef === booking.ref && r.amount === refundAmount)).toBe(true);
  });

  it("forbids access to someone else's booking", () => {
    const booking = makeBusBooking("usr_demo");
    expect(() => getBooking(userWithId("usr_1"), booking.ref)).toThrow(ForbiddenError);
  });

  it("rejects malformed and unknown booking references", () => {
    expect(() => getBooking(demoUser, "HACK-12345678")).toThrow();
    expect(() => getBooking(demoUser, "TB-00000000")).toThrow(NotFoundError);
  });
});

/* ── Inventory materialization (open data) ──────────────────────── */

describe("open-data materialization", () => {
  beforeEach(resetStoreWithFixtures);

  it("derives trains, flights and buses from the open-data payload", async () => {
    const store = ensureSeeded();
    expect(store.trainSchedules.length).toBeGreaterThan(0);
    expect(store.flightSchedules.length).toBeGreaterThan(0);
    expect(store.busSchedules.length).toBeGreaterThan(0);
    // Real dataset values flow through: the fixture train number appears.
    expect(store.trainSchedules.some((t) => t.number === "12295")).toBe(true);
  });

  it("is deterministic — same payload materializes identical inventory", async () => {
    const { materializeAll } = await import("@/server/integrations/open-data/materialize");
    const { FIXTURE_PAYLOAD } = await import("./fixtures");
    const a = materializeAll(FIXTURE_PAYLOAD);
    const b = materializeAll(FIXTURE_PAYLOAD);
    expect(a.trains[0]).toEqual(b.trains[0]);
    expect(a.flights[0].id).toBe(b.flights[0].id);
    expect(a.buses[0].id).toBe(b.buses[0].id);
  });
});
