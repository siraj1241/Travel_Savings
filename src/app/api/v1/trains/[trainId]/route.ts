import type { NextRequest } from "next/server";
import { z } from "zod";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { route, validateQuery } from "@/server/middlewares/http";
import { ok } from "@/server/common/responses";
import { getTrainDetail } from "@/server/modules/trains/train.service";

export const GET = route(async (req: NextRequest, ctx) => {
  ensureInventory();
  const { date } = validateQuery(
    req,
    z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required (yyyy-MM-dd)") }),
  );
  const detail = getTrainDetail(ctx.params.trainId, date);
  return ok(detail);
});
