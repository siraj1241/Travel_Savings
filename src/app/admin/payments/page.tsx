"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import type { Payment } from "@/types";
import { inr, prettyDateTime } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";

export default function AdminPaymentsPage() {
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments", status, page],
    queryFn: () => api.getWithMeta<(Payment & { userName: string })[]>(`/admin/payments${qs({ status, page, limit: 10 })}`),
  });

  const payments = data?.data ?? [];
  const paidTotal = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-h2">Payment management</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter" className="mfield max-w-40 bg-paper-deep">
          {["ALL", "PENDING", "PAID", "FAILED"].map((s) => <option key={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
      </div>
      <p className="text-body text-ink-soft">Collected on this page: <strong className="num text-ink">{inr(paidTotal)}</strong> ({payments.filter((p) => p.status === "PAID").length} paid)</p>

      <AdminTable columns={["Payment ID", "Booking", "Traveller", "Amount", "Method", "Status", "Date"]} loading={isLoading} empty={payments.length === 0}>
        {payments.map((p) => (
          <tr key={p.id} className="transition-colors hover:bg-paper-deep">
            <Td mono>{p.id}</Td>
            <Td mono>{p.bookingRef}</Td>
            <Td>{p.userName}</Td>
            <Td>{inr(p.amount)}</Td>
            <Td>{p.method}</Td>
            <Td><StatusBadge status={p.status} /></Td>
            <Td>{prettyDateTime(p.createdAt)}</Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={setPage} />
    </div>
  );
}
