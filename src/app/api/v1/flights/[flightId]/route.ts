import type { NextRequest } from "next/server";
import { z } from "zod";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateQuery } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { getFlightDetail } from "@/server/modules/flights/flight.service";

export const GET = route(async (req: NextRequest, ctx) => {
  ensureInventory();
  const { date, cabin } = validateQuery(
    req,
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required (yyyy-MM-dd)"),
      cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]).default("ECONOMY"),
    }),
  );
  const detail = getFlightDetail(ctx.params.flightId, date, cabin);
  return ok(detail);
});
