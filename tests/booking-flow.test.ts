import { describe, it, expect, beforeEach } from "vitest";
import { seedStore } from "@/server/db/seed";
import { createEmptyStore } from "@/server/db/store";
import { publicUser } from "@/server/modules/auth/auth.service";
import { searchBuses, reserveBusSeats, getBusDetail } from "@/server/modules/buses/bus.service";
import { searchTrains, reserveTrainSeats } from "@/server/modules/trains/train.service";
import { searchRides, bookRide, publishRide, cancelRideBooking, actOnBooking } from "@/server/modules/rides/ride.service";
import { createBusBooking, cancelBooking, getBooking } from "@/server/modules/bookings/booking.service";
import { createOrder, verifyPayment, gatewaySign, processWebhook } from "@/server/modules/payments/payment.service";
import { ensureSeeded } from "@/server/db/seed";
import { NotFoundError, ConflictError, ForbiddenError } from "@/server/common/errors";
import type { User } from "@/types";

/**
 * Integration tests for the booking core: seat inventory, overbooking
 * prevention, payments with signature verification, cancellations.
 */

function resetStore() {
  const fresh = seedStore();
  const g = globalThis as typeof globalThis & { __travelSaverDb?: ReturnType<typeof createEmptyStore> };
  g.__travelSaverDb = fresh;
}

const demoUser: User = {
  id: "usr_demo",
  name: "Demo Traveller",
  email: "demo@travelsaver.dev",
  phone: "+919812345678",
  role: "USER",
  emailVerified: true,
  phoneVerified: true,
  avatarUrl: null,
  status: "ACTIVE",
  createdAt: "2024-03-05T09:00:00.000Z",
};

const DATE = "2027-03-12"; // a Friday so recurring rides run

describe("bus search & seats", () => {
  beforeEach(resetStore);

  it("searches live buses with per-date seat counts", () => {
    const { items } = searchBuses({ from: "Bangalore", to: "Chennai", date: DATE, passengers: 2, sort: "price", page: 1, limit: 10 });
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].seatsAvailable).toBeGreaterThan(0);
  });

  it("applies price filters", () => {
    const { items } = searchBuses({ from: "Bangalore", to: "Chennai", date: DATE, passengers: 1, sort: "price", maxPrice: 800, page: 1, limit: 10 });
    for (const bus of items) expect(bus.fare).toBeLessThanOrEqual(800);
  });

  it("rejects booking an occupied seat", () => {
    const { items } = searchBuses({ from: "Bangalore", to: "Chennai", date: DATE, passengers: 1, sort: "price", page: 1, limit: 10 });
    const bus = items[0];
    const seat = reserveFirstSeat(bus.id);
    // Reserve once …
    reserveBusSeats(bus.id, DATE, [seat], 1);
    // … same seat again must fail.
    expect(() => reserveBusSeats(bus.id, DATE, [seat], 1)).toThrow(ConflictError);
  });

  it("requires exact seat/passenger match", () => {
    const { items } = searchBuses({ from: "Bangalore", to: "Chennai", date: DATE, passengers: 1, sort: "price", page: 1, limit: 10 });
    const seat = reserveFirstSeat(items[0].id);
    expect(() => reserveBusSeats(items[0].id, DATE, [seat], 2)).toThrow(ConflictError);
  });
});

function reserveFirstSeat(scheduleId: string): string {
  const detail = getBusDetail(scheduleId, DATE);
  const free = detail.seats.find((s) => s.status === "AVAILABLE");
  if (!free) throw new Error("no free seat in fixture");
  return free.id;
}

describe("train booking", () => {
  beforeEach(resetStore);

  it("returns indicative availability, never fabricated confirmations", () => {
    const { items } = searchTrains({ from: "Mumbai", to: "Delhi", date: DATE, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 10 });
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].indicative).toBe(true);
  });

  it("decrements class availability after a booking", () => {
    const { items } = searchTrains({ from: "Bangalore", to: "Chennai", date: DATE, class: "CC", passengers: 1, sort: "price", page: 1, limit: 10 });
    const train = items.find((t) => t.classes.some((c) => c.code === "CC" && c.availability === "AVAILABLE"))!;
    const before = train.classes.find((c) => c.code === "CC")!.availableSeats;
    reserveTrainSeats(train.id, DATE, "CC", 2);
    const after = searchTrains({ from: "Bangalore", to: "Chennai", date: DATE, class: "CC", passengers: 1, sort: "price", page: 1, limit: 10 })
      .items.find((t) => t.id === train.id)!
      .classes.find((c) => c.code === "CC")!.availableSeats;
    expect(after).toBe(before - 2);
  });

  it("refuses NOT_AVAILABLE classes", () => {
    const { items } = searchTrains({ from: "Mumbai", to: "Delhi", date: DATE, class: "ALL", passengers: 1, sort: "price", page: 1, limit: 10 });
    const train = items.find((t) => t.classes.some((c) => c.availability === "NOT_AVAILABLE"))!;
    const code = train.classes.find((c) => c.availability === "NOT_AVAILABLE")!.code;
    expect(() => reserveTrainSeats(train.id, DATE, code, 1)).toThrow(ConflictError);
  });
});

describe("carpool booking & overbooking prevention", () => {
  beforeEach(resetStore);

  it("searches live rides", () => {
    const { items } = searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 });
    expect(items.length).toBeGreaterThan(0);
  });

  it("prevents booking one's own ride", async () => {
    const published = publishRide({ ...demoUser, id: "usr_1" }, {
      from: "Bangalore", to: "Chennai", date: DATE, departureTime: "08:00", durationMinutes: 300, distanceKm: 350,
      seatsTotal: 3, pricePerSeat: 500, stops: [],
      vehicle: { make: "Honda", model: "City", color: "White", plate: "KA 01 AA 1111", type: "Sedan", ac: true },
      preferences: { smoking: false, pets: false, music: true, chatty: "NORMAL", luggage: "SMALL", maxBackpacksPerSeat: 2, instantBooking: true, additionalInstructions: null },
    });
    expect(() =>
      bookRide(demoUserWithId("usr_1"), { rideId: published.id, date: DATE, seats: 1, pickupPoint: "Start", dropPoint: "End" }),
    ).toThrow(ConflictError);
  });

  it("prevents overbooking beyond available seats", async () => {
    // rt_blr_chn_rakesh runs Fri with 3 seats.
    const ride = searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === "rt_blr_chn_rakesh")!;
    const user = demoUserWithId("usr_1");
    // Book all 3 seats in one go.
    await bookRide(user, { rideId: ride.id, date: DATE, seats: 3, pickupPoint: "Madiwala", dropPoint: "Perungudi" });
    // The ride must now be full.
    expect(() =>
      bookRide(demoUserWithId("usr_2"), { rideId: ride.id, date: DATE, seats: 1, pickupPoint: "Madiwala", dropPoint: "Perungudi" }),
    ).toThrow(ConflictError);
  });

  it("driver-approval rides start PENDING and can be accepted or rejected", async () => {
    // rt_blr_coo_meera: instantBooking false, runs Fri.
    const ride = searchRides({ from: "Bangalore", to: "Coorg", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === "rt_blr_coo_meera")!;
    const passenger = demoUserWithId("usr_1");
    const result = await bookRide(passenger, { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Jayanagar", dropPoint: "Madikeri town" });
    expect(result.rideBooking.status).toBe("PENDING");

    // Another passenger's request on the same date.
    const p2 = await bookRide(demoUserWithId("usr_2"), { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Jayanagar", dropPoint: "Suntikoppa" });
    const driverAsUser = demoUserWithId(ride.driverId);
    const accepted = actOnBooking(driverAsUser, result.rideBooking.id, "accept");
    expect(accepted.status).toBe("ACCEPTED");

    // Rejecting releases the seats back.
    actOnBooking(driverAsUser, p2.rideBooking.id, "reject");
    const stillFree = searchRides({ from: "Bangalore", to: "Coorg", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === ride.id)!.seatsAvailable;
    expect(stillFree).toBeGreaterThanOrEqual(3); // 5 total − 2 accepted
  });

  it("cancelling a booking releases seats", async () => {
    const ride = searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 })
      .items.find((r) => r.id === "rt_blr_chn_rakesh")!;
    const user = demoUserWithId("usr_1");
    const before = ride.seatsAvailable;
    const booking = await bookRide(user, { rideId: ride.id, date: DATE, seats: 2, pickupPoint: "Silk Board", dropPoint: "T Nagar" });
    expect(searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 }).items.find((r) => r.id === ride.id)!.seatsAvailable).toBe(before - 2);
    cancelRideBooking(user, booking.rideBooking.id);
    expect(searchRides({ from: "Bangalore", to: "Chennai", date: DATE, seats: 1, sort: "price", timeSlot: "any", instantOnly: "false", page: 1, limit: 10 }).items.find((r) => r.id === ride.id)!.seatsAvailable).toBe(before);
  });
});

function demoUserWithId(id: string): User {
  return { ...demoUser, id };
}

describe("unified booking, payments & cancellations", () => {
  beforeEach(resetStore);

  function makeBusBooking(userId = "usr_demo") {
    const user = demoUserWithId(userId);
    return createBusBooking(user, {
      scheduleId: "bs_blr_chn_01",
      date: DATE,
      seatIds: [reserveFirstSeat("bs_blr_chn_01")],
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
    const user = demoUserWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    const paymentId = "pay_test_ok_001";
    const signature = gatewaySign(order.orderId, paymentId);
    const { booking: confirmed } = verifyPayment(user, {
      bookingRef: booking.ref, orderId: order.orderId, paymentId, signature,
    });
    expect(confirmed.status).toBe("CONFIRMED");
    expect(confirmed.paymentStatus).toBe("PAID");
  });

  it("REJECTS a tampered signature", () => {
    const user = demoUserWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    expect(() =>
      verifyPayment(user, {
        bookingRef: booking.ref, orderId: order.orderId, paymentId: "pay_evil",
        signature: "0".repeat(64),
      }),
    ).toThrow(ForbiddenError);
    expect(getBooking(user, booking.ref).status).not.toBe("CONFIRMED");
  });

  it("webhook processing is idempotent and signature-verified", async () => {
    const user = demoUserWithId("usr_demo");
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
    const first = processWebhook(db, { ...payload, signature });
    expect(first.processed).toBe(true);
    const second = processWebhook(db, { ...payload, signature });
    expect(second.processed).toBe(false); // duplicate ignored
    expect(getBooking(user, booking.ref).status).toBe("CONFIRMED");
  });

  it("cancelling a paid booking computes tiered refund and releases the seat", () => {
    const user = demoUserWithId("usr_demo");
    const booking = makeBusBooking();
    const order = createOrder(user, booking.ref);
    verifyPayment(user, { bookingRef: booking.ref, orderId: order.orderId, paymentId: "pay_cxl_1", signature: gatewaySign(order.orderId, "pay_cxl_1") });

    const { booking: cancelled, refundAmount } = cancelBooking(user, booking.ref, "Change of plans");
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.paymentStatus).toBe("REFUNDED");
    // Departure is far in the future → minimal (10%) charge.
    expect(refundAmount).toBe(Math.round(booking.amount * 0.9));
    const db = ensureSeeded();
    expect(db.refunds.some((r) => r.bookingRef === booking.ref && r.amount === refundAmount)).toBe(true);
  });

  it("forbids access to someone else's booking", () => {
    const booking = makeBusBooking("usr_demo");
    expect(() => getBooking(demoUserWithId("usr_1"), booking.ref)).toThrow(ForbiddenError);
  });

  it("rejects malformed booking references", () => {
    expect(() => getBooking(demoUser, "HACK-12345678")).toThrow();
    expect(() => getBooking(demoUser, "TB-zzzzzzzz")).toThrow();
  });

  it("404s unknown bookings", () => {
    expect(() => getBooking(demoUser, "TB-00000000")).toThrow(NotFoundError);
  });
});
