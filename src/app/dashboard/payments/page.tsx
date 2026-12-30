"use client";

import { useQuery } from "@tanstack/react-query";
import { Wallet, Undo2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { Payment, Refund, Booking } from "@/types";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { inr, prettyDateTime, modeLabel, cityDisplay } from "@/lib/format";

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
      <div>
        <h1 className="text-h2 text-ink">Payments &amp; refunds</h1>
        <p className="muted mt-1 text-body">The full price first — every rupee in and out, with live status.</p>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <Card className="flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-meel-emeraldSoft text-meel-emerald">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="num truncate text-h3 text-ink sm:text-h2">{inr(paidTotal)}</p>
            <p className="text-tiny text-ink-faint">Total paid</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5 p-4 sm:p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-field bg-honey-100 text-honey-700">
            <Undo2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="num truncate text-h3 text-ink sm:text-h2">{inr(refundTotal)}</p>
            <p className="text-tiny text-ink-faint">Total refunded</p>
          </div>
        </Card>
      </div>

      {/* Payment history */}
      <Card padded>
        <CardHeader title="Payment history" subtitle="Every gateway transaction on your account" />
        {payments.isLoading && <CardSkeleton />}
        {payments.isError && <ErrorState message="Could not load payments." onRetry={() => payments.refetch()} />}
        {(payments.data ?? []).length === 0 && !payments.isLoading && (
          <EmptyState icon={<Wallet className="h-6 w-6" />} title="No payments yet" description="Your booking payments will appear here with live status." />
        )}
        <div className="space-y-2.5">
          {(payments.data ?? []).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-field border border-stone-line bg-paper-card p-3.5">
              <div className="min-w-0">
                <p className="num text-small font-bold text-ink-soft">{p.bookingRef}</p>
                <p className="mt-0.5 text-body font-semibold text-ink">
                  <span className="num">{inr(p.amount)}</span> ·{" "}
                  {p.booking ? `${modeLabel(p.booking.mode)} · ${cityDisplay(p.booking.from)} → ${cityDisplay(p.booking.to)}` : p.method}
                </p>
                <p className="num mt-0.5 text-tiny text-ink-faint">{prettyDateTime(p.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusBadge status={p.status} />
                {p.status === "PENDING" && (
                  <Link href={`/booking/${p.bookingRef}`} className="flex items-center gap-1 text-small font-bold text-honey-600 hover:text-honey-700">
                    Pay <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Refunds */}
      <Card padded>
        <CardHeader title="Refund history" subtitle="Automatic on cancellation — 5-7 business days" />
        {refunds.isLoading && <CardSkeleton />}
        {(refunds.data ?? []).length === 0 && !refunds.isLoading && (
          <p className="py-4 text-center text-body text-ink-faint">No refunds — even better 🎉</p>
        )}
        <div className="space-y-2.5">
          {(refunds.data ?? []).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-field border border-stone-line bg-paper-card p-3.5">
              <div className="min-w-0">
                <p className="num text-small font-bold text-ink-soft">{r.bookingRef}</p>
                <p className="mt-0.5 text-body font-semibold text-ink"><span className="num">{inr(r.amount)}</span> refund</p>
                <p className="mt-0.5 text-tiny text-ink-faint">{r.reason} · <span className="num">{prettyDateTime(r.createdAt)}</span></p>
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
