import { env, capabilities } from "@/server/config/env";

/**
 * Supabase REST (PostgREST) client for the shared inventory cache.
 *
 * Uses only the publishable key — the app never needs the secret key.
 * The table is created by supabase/migration.sql; if it is missing (or
 * Supabase is unreachable) every call resolves to null and the app
 * continues from its committed snapshots. No call ever throws.
 */

const CACHE_KEY = "inventory";
const FRESH_MS = 12 * 60 * 60 * 1000; // 12h

export interface InventoryCacheRow {
  payload: unknown;
  source: string;
  synced_at: string;
}

function headers(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function base(): string {
  return `${env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "")}/rest/v1/inventory_cache`;
}

/** Read the cached inventory if present and fresh. Never throws. */
export async function readCache<T>(): Promise<{ data: T; source: string; syncedAt: string } | null> {
  if (!capabilities.supabase) return null;
  try {
    const url = `${base()}?key=eq.${CACHE_KEY}&select=payload,source,synced_at&limit=1`;
    const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(6_000) });
    if (!res.ok) return null;
    const rows = (await res.json()) as InventoryCacheRow[];
    const row = rows[0];
    if (!row?.payload) return null;
    const age = Date.now() - new Date(row.synced_at).getTime();
    if (age > FRESH_MS) return null; // stale → caller refreshes from the open sources
    return { data: row.payload as T, source: row.source, syncedAt: row.synced_at };
  } catch {
    return null;
  }
}

/** Upsert the inventory cache (best effort). Never throws. */
export async function writeCache(payload: unknown, source: string): Promise<void> {
  if (!capabilities.supabase) return;
  try {
    const res = await fetch(`${base()}?on_conflict=key`, {
      method: "POST",
      headers: headers({ Prefer: "resolution=merge-duplicates" }),
      body: JSON.stringify([
        {
          key: CACHE_KEY,
          payload,
          source,
          synced_at: new Date().toISOString(),
        },
      ]),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`[supabase] cache write skipped (${res.status}) — run supabase/migration.sql in the SQL editor to create the table`);
    }
  } catch {
    /* table missing or network error — snapshots remain the source of truth */
  }
}

/** Ping the cache table — used by the health endpoint to report integration state. */
export async function cacheStatus(): Promise<"configured" | "ready" | "unconfigured"> {
  if (!capabilities.supabase) return "unconfigured";
  const hit = await readCache();
  return hit ? "ready" : "configured";
}
