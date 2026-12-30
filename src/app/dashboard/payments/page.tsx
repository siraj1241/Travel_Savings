"use client";

import { useQuery } from "@tanstack/react-query";
import { Wallet, Undo2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { Payment, Refund, Booking } from "@/types";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { inr, prettyDateTime, modeLabel } from "@/lib/format";

export default function PaymentsPage() {
  const payments = useQuery({
    queryKey: ["payments"],
    queryFn: () => api.get<(Payment & { booking?: Booking })[]>("/payments?limit=20"),
  });
  const refunds = useQuery({
    queryKey: ["refunds"],
    queryFn: () => api.get<Refund[]>("/payments/refunds"),
  });

  const paidTotal = (payments.data ?? []).filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);
  const refundTotal = (refunds.data ?? []).filter((r) => r.status === "PROCESSED").reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Payments &amp; refunds</h1>

      <div className="grid grid-cols-2 gap-3.5">
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Wallet className="h-5 w-5" /></span>
          <div>
            <p className="text-lg font-extrabold text-slate-900">{inr(paidTotal)}</p>
            <p className="text-[11px] text-slate-400">Total paid</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-600"><Undo2 className="h-5 w-5" /></span>
          <div>
            <p className="text-lg font-extrabold text-slate-900">{inr(refundTotal)}</p>
            <p className="text-[11px] text-slate-400">Total refunded</p>
          </div>
        </Card>
      </div>

      {/* Payment history */}
      <Card>
        <CardHeader title="Payment history" subtitle="Every gateway transaction on your account" />
        {payments.isLoading && <CardSkeleton />}
        {payments.isError && <ErrorState message="Could not load payments." onRetry={() => payments.refetch()} />}
        {(payments.data ?? []).length === 0 && !payments.isLoading && (
          <EmptyState icon={<Wallet className="h-6 w-6" />} title="No payments yet" description="Your booking payments will appear here with live status." />
        )}
        <div className="space-y-2.5">
          {(payments.data ?? []).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3.5">
              <div>
                <p className="font-mono text-xs font-bold text-slate-500">{p.bookingRef}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">
                  {inr(p.amount)} · {p.booking ? `${modeLabel(p.booking.mode)} · ${p.booking.from} → ${p.booking.to}` : p.method}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{prettyDateTime(p.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusBadge status={p.status} />
                {p.status === "PENDING" && (
                  <Link href={`/booking/${p.bookingRef}`} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline">
                    Pay <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Refunds */}
      <Card>
        <CardHeader title="Refund history" subtitle="Automatic on cancellation — 5-7 business days" />
        {refunds.isLoading && <CardSkeleton />}
        {(refunds.data ?? []).length === 0 && !refunds.isLoading && (
          <p className="py-4 text-center text-sm text-slate-400">No refunds — even better 🎉</p>
        )}
        <div className="space-y-2.5">
          {(refunds.data ?? []).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3.5">
              <div>
                <p className="font-mono text-xs font-bold text-slate-500">{r.bookingRef}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">{inr(r.amount)} refund</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{r.reason} · {prettyDateTime(r.createdAt)}</p>
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
