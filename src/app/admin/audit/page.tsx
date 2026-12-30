"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { ErrorState } from "@/components/ui/states";
import { ScrollText } from "lucide-react";
import { prettyDateTime } from "@/lib/format";

interface AuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  detail: string;
  at: string;
}

export default function AdminAuditPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () => api.get<AuditEntry[]>("/admin/audit"),
  });

  if (isError) return <ErrorState message="Audit logs are restricted to admin roles." onRetry={() => refetch()} />;
  const entries = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
          <ScrollText className="h-6 w-6 text-brand-600" /> Audit log
        </h1>
        <p className="text-xs text-slate-400">Every admin write-action is recorded — the last 500 events.</p>
      </div>

      <AdminTable columns={["When", "Actor", "Action", "Detail"]} loading={isLoading} empty={entries.length === 0}>
        {entries.map((a) => (
          <tr key={a.id} className="transition-colors hover:bg-slate-50">
            <Td mono>{prettyDateTime(a.at)}</Td>
            <Td>{a.actorName}</Td>
            <Td><span className="chip bg-brand-50 font-bold text-brand-700">{a.action}</span></Td>
            <Td>{a.detail}</Td>
          </tr>
        ))}
      </AdminTable>
    </div>
  );
}
