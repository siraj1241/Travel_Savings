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
    <div className="overflow-x-auto rounded-card border border-stone-line bg-paper-card scrollbar-thin">
      <table className="w-full min-w-[640px] text-left text-small">
        <thead>
          <tr className="border-b border-stone-line bg-paper-deep">
            {columns.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-faint">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-line">
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-stone-dark border-t-honey-500" role="status" />
              </td>
            </tr>
          ) : empty ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-small text-ink-faint">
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
  return <td className={`px-4 py-3 text-ink-soft ${mono ? "num text-xs" : ""}`}>{children}</td>;
}
