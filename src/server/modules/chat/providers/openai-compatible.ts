import { env } from "@/server/config/env";
import { ExternalServiceError } from "@/server/common/errors";
import type { AiProvider, AiReply, AiTurn } from "./ai-provider";

/**
 * OpenAI-compatible adapter (works with OpenAI, Azure-style gateways and
 * most self-hosted endpoints exposing /chat/completions). The key is
 * read from the server environment only — the frontend never receives
 * it, and it is never logged.
 */

const TIMEOUT_MS = 20_000;

export class OpenAICompatibleProvider implements AiProvider {
  name = `ai:${env.AI_MODEL ?? "default"}`;

  async complete(system: string, history: AiTurn[], message: string, liveContext: string): Promise<AiReply> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${env.AI_BASE_URL!.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.AI_MODEL ?? "gpt-4o-mini",
          messages: [
            { role: "system", content: system },
            { role: "system", content: `LIVE APP DATA (authoritative, must be used for any availability/price statements):\n${liveContext}` },
            ...history.map((t) => ({ role: t.role === "USER" ? "user" : "assistant", content: t.content })),
            { role: "user", content: message },
          ],
          max_tokens: 700,
          temperature: 0.4,
        }),
      });
      if (!res.ok) {
        throw new ExternalServiceError("The AI assistant is unavailable right now");
      }
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { total_tokens?: number };
      };
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new ExternalServiceError("The AI assistant returned an empty response");
      return {
        content,
        suggestions: [],
        provider: this.name,
        tokensUsed: json.usage?.total_tokens ?? 0,
      };
    } catch (err) {
      if (err instanceof ExternalServiceError) throw err;
      if ((err as Error).name === "AbortError") {
        throw new ExternalServiceError("The AI assistant took too long to respond");
      }
      throw new ExternalServiceError("The AI assistant is unavailable right now");
    } finally {
      clearTimeout(timer);
    }
  }
}
