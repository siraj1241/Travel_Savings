"use client";

import type { ReactNode } from "react";

/** Shared Meel card shell for auth forms. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mcard p-6 animate-fade-up sm:p-8">
      <div className="mb-6">
        <h1 className="text-h2">{title}</h1>
        <p className="mt-1.5 text-body leading-relaxed text-ink-soft">{subtitle}</p>
      </div>
      {children}
      {footer && <div className="mt-5 border-t border-stone-line pt-4 text-center text-body text-ink-soft">{footer}</div>}
    </div>
  );
}
