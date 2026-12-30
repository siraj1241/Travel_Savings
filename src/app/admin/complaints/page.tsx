"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import type { Complaint } from "@/types";
import { prettyDateTime } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { toast } from "@/components/ui/toast-store";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export default function AdminComplaintsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Complaint | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-complaints", status, page],
    queryFn: () => api.getWithMeta<Complaint[]>(`/admin/complaints${qs({ status, page, limit: 10 })}`),
  });

  const update = useMutation({
    mutationFn: ({ id, status: s }: { id: string; status: string }) => api.patch(`/admin/complaints/${id}`, { status: s }),
    onSuccess: () => {
      toast.success("Complaint updated");
      qc.invalidateQueries({ queryKey: ["admin-complaints"] });
    },
    onError: (err) => toast.error("Update failed", err instanceof Error ? err.message : undefined),
  });

  const complaints = data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Complaint management</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter" className="input-base max-w-40 bg-slate-50">
          {["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"].map((s) => <option key={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
      </div>

      <AdminTable columns={["Subject", "From", "Category", "Status", "Received", "Action"]} loading={isLoading} empty={complaints.length === 0}>
        {complaints.map((c) => (
          <tr key={c.id} className="cursor-pointer transition-colors hover:bg-slate-50" onClick={() => setActive(c)}>
            <Td><span className="font-bold text-slate-800">{c.subject}</span></Td>
            <Td>{c.name}<br /><span className="text-[11px] text-slate-400">{c.email}</span></Td>
            <Td>{c.category}</Td>
            <Td><StatusBadge status={c.status} /></Td>
            <Td>{prettyDateTime(c.createdAt)}</Td>
            <Td>
              <Select
                value={c.status}
                onChange={(e) => { e.stopPropagation(); update.mutate({ id: c.id, status: e.target.value }); }}
                aria-label={`Status for ${c.subject}`}
                className="!w-36 !py-1.5 text-xs"
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </Select>
            </Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={setPage} />

      <Modal open={!!active} onClose={() => setActive(null)} title={active?.subject ?? "Complaint"}>
        {active && (
          <Card className="!border-0 !p-0 !shadow-none" hoverable={false} padded={false}>
            <CardHeader title={`${active.name} · ${active.email}`} subtitle={`${active.category} · ${prettyDateTime(active.createdAt)}`} />
            <p className="text-sm leading-relaxed text-slate-600">{active.message}</p>
          </Card>
        )}
      </Modal>
    </div>
  );
}
