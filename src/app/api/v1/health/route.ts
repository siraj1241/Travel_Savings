import { NextResponse } from "next/server";
import { activeProviderName } from "@/server/modules/chat/providers";
import { capabilities } from "@/server/config/env";
import { cacheStatus } from "@/server/integrations/open-data/supabase";
import { ensureInventory } from "@/server/integrations/open-data/inventory.service";
import { getStore } from "@/server/db/store";

/** Liveness + capability probe (never leaks secrets). */
export async function GET() {
  ensureInventory(); // instant — materializes from committed snapshots if needed
  const store = getStore();
  const supabase = await cacheStatus();
  return NextResponse.json({
    success: true,
    message: "TravelSaver API is healthy",
    data: {
      status: "ok",
      time: new Date().toISOString(),
      aiProvider: activeProviderName,
      inventory: {
        source: store.inventorySource,
        syncedAt: store.inventorySyncedAt,
        buses: store.busSchedules.length,
        trains: store.trainSchedules.length,
        flights: store.flightSchedules.length,
      },
      capabilities: {
        email: capabilities.email,
        sms: capabilities.sms,
        payments: capabilities.payments,
        ai: capabilities.ai,
        supabase: supabase, // unconfigured | configured | ready
      },
    },
    meta: null,
  });
}
