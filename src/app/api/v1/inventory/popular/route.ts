import { route } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { getStore } from "@/server/db/store";
import type { FlightSchedule, TrainSchedule } from "@/types";

/**
 * GET /api/v1/inventory/popular — trending routes per mode computed from
 * the synced open-data inventory (real service counts + real min fares).
 */
export const GET = route(async () => {
  ensureInventory();
  const store = getStore();

  const busAgg = aggregate(
    store.busSchedules.map((b) => ({ from: b.from, to: b.to, fare: b.fare })),
    "BUS",
  );
  const trainAgg = aggregate(
    store.trainSchedules.map((t: TrainSchedule) => ({
      from: t.from,
      to: t.to,
      fare: Math.min(...t.classes.map((c) => c.fare)),
    })),
    "TRAIN",
  );
  const flightAgg = aggregate(
    store.flightSchedules.map((f: FlightSchedule) => ({
      from: f.from,
      to: f.to,
      fare: f.fare.ECONOMY?.total ?? 0,
    })),
    "FLIGHT",
  );

  return ok({ BUS: busAgg, TRAIN: trainAgg, FLIGHT: flightAgg }, "Popular routes from live inventory");
});

function aggregate(items: { from: string; to: string; fare: number }[], mode: string) {
  const byRoute = new Map<string, { from: string; to: string; services: number; minFare: number }>();
  for (const it of items) {
    const key = `${it.from}|${it.to}`;
    const cur = byRoute.get(key) ?? { from: it.from, to: it.to, services: 0, minFare: Infinity };
    cur.services += 1;
    cur.minFare = Math.min(cur.minFare, it.fare);
    byRoute.set(key, cur);
  }
  void mode;
  return [...byRoute.values()]
    .sort((a, b) => b.services - a.services)
    .slice(0, 6)
    .map((r) => ({ ...r, minFare: isFinite(r.minFare) ? r.minFare : 0 }));
}
