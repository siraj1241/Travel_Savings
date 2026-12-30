"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/types";
import { Button } from "./button";

export function Pagination({ meta, onPage }: { meta: PaginationMeta | null; onPage: (page: number) => void }) {
  if (!meta || meta.totalPages <= 1) return null;
  const pages = Array.from({ length: meta.totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === meta.totalPages || Math.abs(p - meta.page) <= 1,
  );

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <Button variant="out" size="sm" onClick={() => onPage(meta.page - 1)} disabled={!meta.hasPreviousPage} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-ink-faint">…</span>}
          <button
            onClick={() => onPage(p)}
            aria-current={p === meta.page ? "page" : undefined}
            className={
              p === meta.page
                ? "num h-9 min-w-9 rounded-field bg-ink px-2 text-small font-bold text-paper-card"
                : "num h-9 min-w-9 rounded-field px-2 text-small font-semibold text-ink-soft transition-colors hover:bg-stone-chip hover:text-ink"
            }
          >
            {p}
          </button>
        </span>
      ))}
      <Button variant="out" size="sm" onClick={() => onPage(meta.page + 1)} disabled={!meta.hasNextPage} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  );
}
