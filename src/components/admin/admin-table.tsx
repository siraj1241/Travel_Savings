"use client";

import type { ReactNode } from "react";

/** Shared admin table shell — responsive with overflow scroll on mobile. */
export function AdminTable({
  columns,
  children,
  empty,
  loading,
}: {
  columns: string[];
  children: ReactNode;
  empty?: boolean;
  loading?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white scrollbar-thin">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {columns.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" role="status" />
              </td>
            </tr>
          ) : empty ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-slate-400">
                No records match your filters.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, mono }: { children: ReactNode; mono?: boolean }) {
  return <td className={`px-4 py-3 text-slate-600 ${mono ? "font-mono text-xs" : ""}`}>{children}</td>;
}
