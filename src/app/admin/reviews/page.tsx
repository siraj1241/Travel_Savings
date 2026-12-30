"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { RideReview } from "@/types";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast-store";
import { Star, Trash2, Flag } from "lucide-react";
import { timeAgo } from "@/lib/format";

export default function AdminReviewsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<RideReview | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-reviews", page],
    queryFn: () => api.getWithMeta<(RideReview & { flagged: boolean })[]>(`/admin/reviews?page=${page}&limit=10`),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/reviews/${id}`),
    onSuccess: () => {
      toast.success("Review removed", "The aggregate rating recalculates automatically.");
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["admin-reviews"] });
    },
    onError: (err) => toast.error("Could not remove", err instanceof Error ? err.message : undefined),
  });

  const reviews = data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Review moderation</h1>
        <p className="text-xs text-slate-400">Auto-flagged reviews are highlighted for a closer look.</p>
      </div>

      <AdminTable columns={["Ride", "Author", "Rating", "Comment", "Flagged", "When", "Action"]} loading={isLoading} empty={reviews.length === 0}>
        {reviews.map((r) => (
          <tr key={r.id} className="transition-colors hover:bg-slate-50">
            <Td mono>{r.rideId}</Td>
            <Td>{r.authorName}</Td>
            <Td>
              <span className="flex items-center gap-1 font-bold text-amber-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}
              </span>
            </Td>
            <Td><span className="line-clamp-2 max-w-72">{r.comment ?? "—"}</span></Td>
            <Td>{r.flagged ? <Badge variant="error"><Flag className="h-3 w-3" /> flagged</Badge> : <Badge variant="success">clean</Badge>}</Td>
            <Td>{timeAgo(r.createdAt)}</Td>
            <Td>
              <Button size="sm" variant="ghost" className="!text-red-600" onClick={() => setDeleteTarget(r)}>
                <Trash2 className="h-4 w-4" /> Remove
              </Button>
            </Td>
          </tr>
        ))}
      </AdminTable>
      <Pagination meta={data?.meta ?? null} onPage={setPage} />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Remove this review?"
        description="Moderation removes the review from the platform. Only completed-ride authors can post reviews in the first place."
        confirmLabel="Remove review"
        destructive
        loading={remove.isPending}
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
