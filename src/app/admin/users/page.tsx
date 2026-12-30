"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "@/lib/api-client";
import type { PaginationMeta, Role, User } from "@/types";
import { inr, prettyDate } from "@/lib/format";
import { AdminTable, Td } from "@/components/admin/admin-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/input";
import { toast } from "@/components/ui/toast-store";
import { useAuthStore } from "@/store/auth-store";
import { Ban, CheckCircle2, Eye, KeyRound } from "lucide-react";

interface AdminUser extends User {
  bookingCount: number;
  totalSpent: number;
}

export default function AdminUsersPage() {
  const me = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ q: "", status: "ALL", role: "ALL", page: 1 });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ user: AdminUser; action: "SUSPENDED" | "ACTIVE" } | null>(null);

  const query = qs({ q: filters.q || undefined, status: filters.role ? filters.status : "ALL", role: filters.role, page: filters.page, limit: 10 });
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-users", filters],
    queryFn: () => api.getWithMeta<AdminUser[]>(`/admin/users${query}`),
  });

  const { data: detail } = useQuery({
    queryKey: ["admin-user", detailId],
    queryFn: () => api.get<{ user: AdminUser; bookings: { ref: string; mode: string; amount: number; status: string; travelDate: string }[]; publishedRides: unknown[] }>(`/admin/users/${detailId}`),
    enabled: !!detailId,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "ACTIVE" | "SUSPENDED" }) => api.post(`/admin/users/${id}/status`, { status }),
    onSuccess: (_d, vars) => {
      toast.success(vars.status === "SUSPENDED" ? "User suspended — all sessions revoked" : "User reactivated");
      setStatusTarget(null);
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error("Action failed", err instanceof Error ? err.message : undefined),
  });

  const setRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.post(`/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error("Role change failed", err instanceof Error ? err.message : undefined),
  });

  const users = data?.data ?? [];
  const isSuper = me?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-h2">User management</h1>
        <div className="flex flex-wrap gap-2.5">
          <input
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
            placeholder="Search name, email, phone…"
            aria-label="Search users"
            className="mfield max-w-64"
          />
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })} aria-label="Status filter" className="mfield max-w-36 bg-paper-deep">
            {["ALL", "ACTIVE", "SUSPENDED", "DEACTIVATED"].map((s) => <option key={s} value={s}>{s === "ALL" ? "All statuses" : s}</option>)}
          </select>
          <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })} aria-label="Role filter" className="mfield max-w-40 bg-paper-deep">
            {["ALL", "USER", "SUPER_ADMIN", "ADMIN", "OPERATIONS", "SUPPORT", "FINANCE"].map((r) => <option key={r} value={r}>{r === "ALL" ? "All roles" : r}</option>)}
          </select>
        </div>
      </div>

      <AdminTable columns={["User", "Contact", "Role", "Status", "Bookings", "Spent", "Actions"]} loading={isLoading} empty={users.length === 0}>
        {users.map((u) => (
          <tr key={u.id} className="transition-colors hover:bg-paper-deep">
            <Td>
              <div className="flex items-center gap-2.5">
                <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                <div>
                  <p className="text-body font-bold text-ink">{u.name}</p>
                  <p className="text-tiny text-ink-faint">Joined {prettyDate(u.createdAt.slice(0, 10))}</p>
                </div>
              </div>
            </Td>
            <Td mono>{u.email}<br />{u.phone}</Td>
            <Td>
              {isSuper ? (
                <select
                  value={u.role}
                  onChange={(e) => setRole.mutate({ id: u.id, role: e.target.value })}
                  disabled={u.id === me?.id}
                  aria-label={`Role for ${u.name}`}
                  className="rounded-field border border-stone-line bg-paper-deep px-2 py-1 text-small font-semibold text-ink-soft"
                >
                  {(["USER", "OPERATIONS", "SUPPORT", "FINANCE", "ADMIN", "SUPER_ADMIN"] as Role[]).map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              ) : (
                <span className="mbadge bg-stone-chip text-ink-soft">{u.role}</span>
              )}
            </Td>
            <Td><StatusBadge status={u.status} /></Td>
            <Td>{u.bookingCount}</Td>
            <Td>{inr(u.totalSpent)}</Td>
            <Td>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setDetailId(u.id)} aria-label={`View ${u.name}`}>
                  <Eye className="h-4 w-4" />
                </Button>
                {u.status === "ACTIVE" ? (
                  <Button size="sm" variant="ghost" className="!text-red-600" disabled={u.id === me?.id} onClick={() => setStatusTarget({ user: u, action: "SUSPENDED" })} aria-label={`Suspend ${u.name}`}>
                    <Ban className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" className="!text-meel-emerald" onClick={() => setStatusTarget({ user: u, action: "ACTIVE" })} aria-label={`Reactivate ${u.name}`}>
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Td>
          </tr>
        ))}
      </AdminTable>

      <Pagination meta={data?.meta ?? null} onPage={(p) => setFilters({ ...filters, page: p })} />

      {/* User detail modal */}
      <Modal open={!!detailId} onClose={() => setDetailId(null)} title={detail?.user.name ?? "User details"} size="lg">
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <Info label="Email" value={detail.user.email} />
              <Info label="Phone" value={detail.user.phone} />
              <Info label="Role" value={detail.user.role} />
              <Info label="Status" value={detail.user.status} />
              <Info label="Email verified" value={detail.user.emailVerified ? "Yes" : "No"} />
              <Info label="Phone verified" value={detail.user.phoneVerified ? "Yes" : "No"} />
            </div>
            <div>
              <p className="label flex items-center gap-1.5"><KeyRound className="h-3.5 w-3.5" /> Booking history ({detail.bookings.length})</p>
              <div className="mt-2 max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
                {detail.bookings.length === 0 && <p className="text-small text-ink-faint">No bookings.</p>}
                {detail.bookings.map((b) => (
                  <div key={b.ref} className="flex items-center justify-between rounded-field bg-paper-deep px-3 py-2 text-small">
                    <span className="num font-bold text-ink-soft">{b.ref}</span>
                    <span className="text-ink-faint">{b.mode} · {prettyDate(b.travelDate)}</span>
                    <span className="font-bold text-ink">{inr(b.amount)}</span>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!statusTarget}
        title={statusTarget?.action === "SUSPENDED" ? `Suspend ${statusTarget?.user.name}?` : `Reactivate ${statusTarget?.user.name}?`}
        description={
          statusTarget?.action === "SUSPENDED"
            ? "The user is signed out everywhere and cannot sign in until reactivated. Their bookings remain intact."
            : "The user will be able to sign in and book again immediately."
        }
        confirmLabel={statusTarget?.action === "SUSPENDED" ? "Suspend" : "Reactivate"}
        destructive={statusTarget?.action === "SUSPENDED"}
        loading={setStatus.isPending}
        onConfirm={() => statusTarget && setStatus.mutate({ id: statusTarget.user.id, status: statusTarget.action })}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-field bg-paper-deep p-3">
      <p className="text-tiny font-semibold text-ink-faint">{label}</p>
      <p className="mt-0.5 text-body font-bold text-ink">{value}</p>
    </div>
  );
}
