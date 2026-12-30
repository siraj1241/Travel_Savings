"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import type { Refund } from "@/types";
import { inr, prettyDateTime } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";

export default function AdminRefundsPage() {
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-refunds", status, page],
    queryFn: () => api.getWithMeta<Refund[]>(`/admin/refunds${qs({ status, page, limit: 10 })}`),
  });

  const refunds = data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Refund management</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter" className="input-base max-w-40 bg-slate-50">
          {["ALL", "PENDING", "PROCESSED", "FAILED"].map((s) => <option key={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
      </div>

      <AdminTable columns={["Refund ID", "Booking", "Payment", "Amount", "Reason", "Status", "Date"]} loading={isLoading} empty={refunds.length === 0}>
        {refunds.map((r) => (
          <tr key={r.id} className="transition-colors hover:bg-slate-50">
            <Td mono>{r.id}</Td>
            <Td mono>{r.bookingRef}</Td>
            <Td mono>{r.paymentId}</Td>
            <Td>{inr(r.amount)}</Td>
            <Td>{r.reason}</Td>
            <Td><StatusBadge status={r.status} /></Td>
            <Td>{prettyDateTime(r.createdAt)}</Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={setPage} />
    </div>
  );
}
