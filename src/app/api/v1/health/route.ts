import { NextResponse } from "next/server";
import { activeProviderName } from "@/server/modules/chat/providers";
import { capabilities } from "@/server/config/env";

/** Liveness + capability probe (never leaks secrets). */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: "TravelSaver API is healthy",
    data: {
      status: "ok",
      time: new Date().toISOString(),
      aiProvider: activeProviderName,
      capabilities: {
        email: capabilities.email,
        sms: capabilities.sms,
        payments: capabilities.payments,
        ai: capabilities.ai,
      },
    },
    meta: null,
  });
}
