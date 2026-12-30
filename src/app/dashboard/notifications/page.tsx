"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import type { AppNotification } from "@/types";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast-store";
import { prettyDateTime } from "@/lib/format";
import { clsx } from "clsx";

export default function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<{ notifications: AppNotification[]; unread: number }>("/notifications"),
  });

  const markAll = useMutation({
    mutationFn: () => api.post("/notifications/read-all"),
    onSuccess: () => {
      toast.success("All marked as read");
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markOne = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const notifications = data?.notifications ?? [];

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Notifications</h1>
        {(data?.unread ?? 0) > 0 && (
          <Button size="sm" variant="outline" onClick={() => markAll.mutate()} loading={markAll.isPending}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading && <CardSkeleton />}
      {isError && <ErrorState message="Could not load notifications." onRetry={() => refetch()} />}
      {!isLoading && !isError && notifications.length === 0 && (
        <EmptyState icon={<Bell className="h-6 w-6" />} title="You're all caught up" description="Booking updates, ride requests and refund alerts will appear here." />
      )}

      <div className="space-y-2.5">
        {notifications.map((n) => (
          <button
            key={n.id}
            onClick={() => !n.read && markOne.mutate(n.id)}
            className={clsx(
              "card block w-full text-left transition-colors",
              !n.read ? "border-brand-200 bg-brand-50/40" : "",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">{n.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{n.body}</p>
              </div>
              <span className="shrink-0 text-[11px] text-slate-400">{prettyDateTime(n.createdAt)}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="chip bg-slate-100 text-slate-500">{n.type}</span>
              {!n.read && <span className="chip bg-brand-600 text-white">New</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
