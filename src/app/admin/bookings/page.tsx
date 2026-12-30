"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import type { Booking } from "@/types";
import { inr, prettyDate, prettyTime, modeLabel } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";

export default function AdminBookingsPage() {
  const [filters, setFilters] = useState({ mode: "ALL", status: "ALL", q: "", page: 1 });
  const query = qs({ mode: filters.mode, status: filters.status, q: filters.q || undefined, page: filters.page, limit: 10 });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-bookings", filters],
    queryFn: () => api.getWithMeta<(Booking & { userEmail: string; userName: string })[]>(`/admin/bookings${query}`),
  });

  const bookings = data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Booking management</h1>
      <div className="flex flex-wrap gap-2.5">
        <input
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
          placeholder="Search reference or email…"
          aria-label="Search bookings"
          className="input-base max-w-64"
        />
        <select value={filters.mode} onChange={(e) => setFilters({ ...filters, mode: e.target.value, page: 1 })} aria-label="Mode filter" className="input-base max-w-36 bg-slate-50">
          {["ALL", "BUS", "TRAIN", "FLIGHT", "RIDE"].map((m) => <option key={m}>{m === "ALL" ? "All modes" : m}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })} aria-label="Status filter" className="input-base max-w-40 bg-slate-50">
          {["ALL", "PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].map((s) => <option key={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
      </div>

      <AdminTable columns={["Reference", "Traveller", "Route", "Travel", "Amount", "Status", "Payment"]} loading={isLoading} empty={bookings.length === 0}>
        {bookings.map((b) => (
          <tr key={b.ref} className="transition-colors hover:bg-slate-50">
            <Td mono><span className="font-bold text-slate-700">{b.ref}</span><br />{modeLabel(b.mode)}</Td>
            <Td>{b.userName}<br /><span className="text-[11px] text-slate-400">{b.userEmail}</span></Td>
            <Td>{b.from} → {b.to}<br /><span className="text-[11px] text-slate-400">{b.title}</span></Td>
            <Td>{prettyDate(b.travelDate)}<br /><span className="text-[11px] text-slate-400">{prettyTime(b.departureTime)}</span></Td>
            <Td>{inr(b.amount)}</Td>
            <Td><StatusBadge status={b.status} /></Td>
            <Td><StatusBadge status={b.paymentStatus} /></Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={(p) => setFilters({ ...filters, page: p })} />
    </div>
  );
}
