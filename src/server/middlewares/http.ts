import type { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { errorResponse } from "@/server/common/responses";
import { ValidationError } from "@/server/common/errors";

/**
 * HTTP middleware wrappers for route handlers (the "controller" layer).
 * Order of composition: route() → withAuth/withRoles → validate/validateQuery.
 */

export type RouteContext = { params: Record<string, string> };

/** Global error boundary + request logging for every handler. */
export function route(handler: (req: NextRequest, ctx: RouteContext) => Promise<Response>) {
  return async (req: NextRequest, ctx: unknown): Promise<Response> => {
    const started = Date.now();
    const path = new URL(req.url).pathname;
    try {
      const raw = ctx as { params?: unknown } | undefined;
      let params: Record<string, string> = {};
      if (raw?.params instanceof Promise) {
        params = (await raw.params) as Record<string, string>;
      } else if (raw && typeof raw.params === "object" && raw.params !== null) {
        params = raw.params as Record<string, string>;
      }
      const res = await handler(req, { params });
      if (process.env.NODE_ENV !== "production") {
        console.log(`[api] ${req.method} ${path} → ${res.status} (${Date.now() - started}ms)`);
      }
      return res;
    } catch (err) {
      console.error(`[api] ${req.method} ${path} failed (${Date.now() - started}ms)`);
      return errorResponse(err);
    }
  };
}

/** Parse + validate a JSON body against a Zod schema. */
export async function validateBody<S extends z.ZodTypeAny>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ValidationError([{ path: "body", message: "Request body must be valid JSON" }]);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw parsed.error;
  return parsed.data;
}

/** Validate query params against a Zod schema. */
export function validateQuery<S extends z.ZodTypeAny>(req: NextRequest, schema: S): z.infer<S> {
  const sp = new URL(req.url).searchParams;
  const raw: Record<string, string> = {};
  sp.forEach((v, k) => {
    raw[k] = v;
  });
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw parsed.error;
  return parsed.data;
}

export { ZodError };
