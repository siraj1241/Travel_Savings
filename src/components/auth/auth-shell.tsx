"use client";

import type { ReactNode } from "react";

/** Shared card shell for auth forms. */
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
    <div className="card p-6 sm:p-8 animate-fade-up">
      <div className="mb-6">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{subtitle}</p>
      </div>
      {children}
      {footer && <div className="mt-5 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">{footer}</div>}
    </div>
  );
}
