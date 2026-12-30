import { describe, it, expect, beforeEach } from "vitest";
import { FallbackProvider } from "@/server/modules/chat/providers/fallback";
import { resetStoreWithFixtures } from "./fixtures";

/**
 * Ask Meel fallback tests — the assistant must understand broken English
 * and answer from LIVE fixture inventory (never hardcoded responses).
 */

const provider = new FallbackProvider();

async function ask(message: string, liveContext = "") {
  return provider.complete("system", [], message, liveContext);
}

describe("Ask Meel fallback — broken-English understanding", () => {
  beforeEach(resetStoreWithFixtures);

  it("understands 'i want bus bangalore to chennai' and returns live buses", async () => {
    const reply = await ask("i want bus bangalore to chennai");
    expect(reply.provider).toBe("fallback");
    // Fixture inventory has Bangalore→Chennai buses — a live fare must appear.
    expect(reply.content).toMatch(/Live buses from Bangalore to Chennai/);
    expect(reply.content).toMatch(/₹/);
    expect(reply.content).toMatch(/departs/);
    expect(reply.suggestions.length).toBeGreaterThan(0);
  });

  it("survives typos ('bus bangaluru to chennai') and still resolves the route", async () => {
    const reply = await ask("bus bangaluru to chennai");
    expect(reply.content).toMatch(/Bangalore to Chennai/);
  });

  it("resolves route direction from word order, not the city list", async () => {
    const reply = await ask("any train from chennai to bangalore tomorrow");
    // Fixture trains run Bangalore→Chennai, so the honest answer is "no results"
    // — but the ROUTE must read Chennai→Bangalore, not get flipped.
    expect(reply.content).toMatch(/Chennai to Bangalore/);
  });

  it("keeps the 'indicative until charting' warning on train answers", async () => {
    const reply = await ask("find train bangalore to chennai");
    expect(reply.content).toMatch(/indicative until/i);
    expect(reply.content).toMatch(/12675|12295/);
  });

  it("answers 'how cancel my ticket' with cancellation steps and the user's real booking refs", async () => {
    const reply = await ask("how cancel my ticket", "Today is 2026-12-30.\nUser's recent bookings: TB-AB12CD34 (BUS, CONFIRMED).");
    expect(reply.content).toMatch(/My bookings/);
    expect(reply.content).toContain("TB-AB12CD34");
    expect(reply.content).toMatch(/90%/);
  });

  it("answers refund timing questions", async () => {
    const reply = await ask("when my refund will come");
    expect(reply.content).toMatch(/5–7 business days/);
  });

  it("asks for the route when only a mode is given ('find car ride tomorrow')", async () => {
    const reply = await ask("find car ride tomorrow");
    expect(reply.content).toMatch(/which route/i);
  });

  it("plans 'goa trip 3 days' from the destination guides", async () => {
    const reply = await ask("plan goa trip 3 days");
    expect(reply.content).toMatch(/3-day Goa plan/);
    expect(reply.content).toMatch(/Day 1/);
  });

  it("compares live modes for 'cheapest bangalore to chennai'", async () => {
    const reply = await ask("cheapest bangalore to chennai");
    expect(reply.content).toMatch(/Cheapest ways Bangalore → Chennai/);
  });

  it("offers the modes when two cities are mentioned without one", async () => {
    const reply = await ask("bangalore to chennai");
    expect(reply.content).toMatch(/Bangalore → Chennai/);
    expect(reply.suggestions.join(" ")).toMatch(/Bus Bangalore to Chennai/);
  });

  it("greets as Meel and never calls itself TravelSaver", async () => {
    const reply = await ask("hello");
    expect(reply.content).toMatch(/I'm Meel/);
    expect(reply.content).not.toMatch(/TravelSaver/i);
  });
});
