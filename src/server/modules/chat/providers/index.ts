import { capabilities } from "@/server/config/env";
import type { AiProvider } from "./ai-provider";
import { FallbackProvider } from "./fallback";
import { OpenAICompatibleProvider } from "./openai-compatible";

/** Provider factory — picks the configured provider, falls back safely. */
export function getAiProvider(): AiProvider {
  if (capabilities.ai) {
    return new OpenAICompatibleProvider();
  }
  return new FallbackProvider();
}

export const activeProviderName = capabilities.ai ? "configured-ai" : "fallback";
