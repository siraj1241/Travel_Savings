"use client";

import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { useToastStore } from "./toast-store";

/** Toast viewport — fixed bottom-right on desktop, top on mobile. */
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
          className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lifted animate-fade-up"
        >
          {t.variant === "success" && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />}
          {t.variant === "error" && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />}
          {t.variant === "info" && <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{t.description}</p>}
          </div>
          <button
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
