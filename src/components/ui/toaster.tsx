"use client";

import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { useToastStore } from "./toast-store";

/** Toast viewport — Meel card language, top on mobile, bottom-right on desktop. */
export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:top-auto sm:bottom-4 sm:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border border-stone-line bg-paper-card p-3.5 text-ink shadow-lift animate-fade-up"
        >
          {t.variant === "success" && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-meel-emerald" />}
          {t.variant === "error" && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-meel-rose" />}
          {t.variant === "info" && <Info className="mt-0.5 h-5 w-5 shrink-0 text-meel-sky" />}
          <div className="min-w-0 flex-1">
            <p className="text-body font-bold">{t.title}</p>
            {t.description && <p className="mt-0.5 text-small leading-relaxed text-ink-soft">{t.description}</p>}
          </div>
          <button
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss notification"
            className="rounded-field p-1 text-ink-faint transition-colors hover:bg-stone-chip hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
