/**
 * Central API client — the single place where fetch configuration lives.
 * Auth is cookie-based (HttpOnly), so no tokens are attached manually.
 * NEXT_PUBLIC_API_BASE_URL lets the frontend target a separate backend
 * in deployed environments; same-origin by default.
 */

import type { ApiResponse, PaginationMeta } from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface Envelope<T> extends ApiResponse<T> {
  errors?: { path: string; message: string }[];
}

async function request<T>(path: string, init?: RequestInit & { retryOn401?: boolean }): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });

  // Transparent session refresh once on 401, then replay the request.
  if (res.status === 401 && init?.retryOn401 !== false && !path.startsWith("/auth/")) {
    const refreshed = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshed.ok) {
      return request<T>(path, { ...init, retryOn401: false });
    }
  }

  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json) throw new ApiError(res.status, "The server sent an unreadable response");
  if (!res.ok || !json.success) {
    throw new ApiError(res.status, json.message ?? "Request failed", json.errors ?? []);
  }
  return json.data;
}

async function requestWithMeta<T>(path: string, init?: RequestInit): Promise<{ data: T; meta: PaginationMeta | null }> {
  const res = await fetch(`${BASE}${path}`, { credentials: "include", ...init });
  if (res.status === 401 && !path.startsWith("/auth/")) {
    const refreshed = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include" });
    if (refreshed.ok) return requestWithMeta<T>(path, init);
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json) throw new ApiError(res.status, "The server sent an unreadable response");
  if (!res.ok || !json.success) {
    throw new ApiError(res.status, json.message ?? "Request failed", json.errors ?? []);
  }
  return { data: json.data, meta: json.meta };
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  getWithMeta: <T>(path: string) => requestWithMeta<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

/** Build a query string, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null | boolean>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
