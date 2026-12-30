/**
 * AI provider abstraction. The chat service talks to this interface only;
 * concrete adapters live in this folder:
 *   - openai-compatible.ts → real provider (env: AI_API_KEY/AI_BASE_URL/AI_MODEL)
 *   - fallback.ts          → deterministic, data-grounded assistant used when
 *                            no provider is configured.
 * The API key never leaves the server.
 */

export interface AiTurn {
  role: "USER" | "ASSISTANT";
  content: string;
}

export interface AiReply {
  content: string;
  suggestions: string[];
  provider: string;
  tokensUsed: number;
}

export interface AiProvider {
  name: string;
  complete(system: string, history: AiTurn[], message: string, liveContext: string): Promise<AiReply>;
}
