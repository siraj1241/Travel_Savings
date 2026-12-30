"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import { inr } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { Ban } from "lucide-react";

interface AdminRide {
  id: string;
  from: string;
  to: string;
  date: string;
  departureTime: string;
  pricePerSeat: number;
  seatsTotal: number;
  status: string;
  driverName: string;
  source: "user-published" | "verified-partner";
  bookings: number;
}

export default function AdminRidesPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<AdminRide | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-rides", status, page],
    queryFn: () => api.getWithMeta<AdminRide[]>(`/admin/rides${qs({ status, page, limit: 10 })}`),
  });

  const cancelRide = useMutation({
    mutationFn: (id: string) => api.post(`/admin/rides/${id}/cancel`),
    onSuccess: () => {
      toast.success("Ride cancelled by admin", "Passengers are notified and refunded in full.");
      setCancelTarget(null);
      qc.invalidateQueries({ queryKey: ["admin-rides"] });
    },
    onError: (err) => toast.error("Could not cancel", err instanceof Error ? err.message : undefined),
  });

  const rides = data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Ride management</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status filter" className="input-base max-w-44 bg-slate-50">
          {["ALL", "PUBLISHED", "FULL", "CANCELLED", "COMPLETED"].map((s) => <option key={s}>{s === "ALL" ? "All statuses" : s}</option>)}
        </select>
        <p className="text-xs text-slate-400">Verified partner rides run on recurring schedules; user-published rides are one-off.</p>
      </div>

      <AdminTable columns={["Route", "Driver", "Departure", "Price", "Seats", "Bookings", "Status", "Actions"]} loading={isLoading} empty={rides.length === 0}>
        {rides.map((r) => (
          <tr key={r.id} className="transition-colors hover:bg-slate-50">
            <Td>{r.from} → {r.to}</Td>
            <Td>
              {r.driverName}<br />
              <Badge variant={r.source === "verified-partner" ? "info" : "neutral"} className="mt-1">{r.source === "verified-partner" ? "partner" : "user"}</Badge>
            </Td>
            <Td>{r.date === "recurring" ? "Recurring" : r.date}<br /><span className="text-[11px] text-slate-400">{r.departureTime}</span></Td>
            <Td>{inr(r.pricePerSeat)}</Td>
            <Td>{r.seatsTotal}</Td>
            <Td>{r.bookings}</Td>
            <Td><StatusBadge status={r.status} /></Td>
            <Td>
              {r.source === "user-published" && r.status !== "CANCELLED" && (
                <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => setCancelTarget(r)}>
                  <Ban className="h-4 w-4" /> Cancel
                </Button>
              )}
            </Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={setPage} />

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this ride?"
        description="Admin cancellation notifies all booked passengers and triggers full refunds."
        confirmLabel="Cancel ride"
        destructive
        loading={cancelRide.isPending}
        onConfirm={() => cancelTarget && cancelRide.mutate(cancelTarget.id)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
