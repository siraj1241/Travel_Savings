"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ShieldCheck, Lock, CreditCard, Smartphone, Landmark, Info, Timer } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Booking } from "@/types";
import { inr, prettyDate, prettyTime, modeLabel, prettyDateTime } from "@/lib/format";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { clsx } from "clsx";

const METHODS = [
  { id: "upi", label: "UPI / Wallets", icon: Smartphone, note: "GPay · PhonePe · Paytm" },
  { id: "card", label: "Card", icon: CreditCard, note: "Visa · Mastercard · RuPay" },
  { id: "netbanking", label: "Netbanking", icon: Landmark, note: "All major banks" },
];

function PaymentInner() {
  const { ref } = useParams<{ ref: string }>();
  const router = useRouter();
  const [method, setMethod] = useState("upi");
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["booking", ref],
    queryFn: () => api.get<{ booking: Booking }>(`/bookings/${ref}`),
  });

  const booking = data?.booking;

  // Seat-hold countdown.
  useEffect(() => {
    if (!booking) return;
    const tick = () => setMinutesLeft(Math.max(Math.floor((new Date(booking.payableBy).getTime() - Date.now()) / 60000), 0));
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, [booking]);

  const pay = useMutation({
    mutationFn: async () => {
      // 1) server creates the order from the authoritative booking amount
      const order = await api.post<{ orderId: string; amount: number }>("/payments/create-order", { bookingRef: ref });
      // 2) gateway charge → signature. With a real gateway this comes from
      //    the provider SDK; here the dev-gateway endpoint mints it.
      const paymentId = `pay_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const { signature } = await api.post<{ signature: string }>("/payments/dev-sign", { orderId: order.orderId, paymentId });
      // 3) server verifies the signature + amount and confirms the booking
      return api.post<{ booking: Booking }>("/payments/verify", { bookingRef: ref, orderId: order.orderId, paymentId, signature });
    },
    onSuccess: () => {
      toast.success("Payment successful 🎉", "Your booking is confirmed.");
      router.push(`/booking/${ref}/success`);
    },
    onError: (err) => {
      toast.error("Payment failed", err instanceof Error ? err.message : undefined);
      refetch();
    },
  });

  if (isError) return <div className="container-app py-10"><ErrorState message="Booking not found or you're signed in with a different account." /></div>;

  return (
    <div className="container-app max-w-4xl py-6">
      {isLoading || !booking ? (
        <Skeleton className="h-96" />
      ) : booking.paymentStatus === "PAID" ? (
        <Card className="p-8 text-center">
          <p className="text-base font-bold text-emerald-600">This booking is already paid ✓</p>
          <Link href={`/booking/${ref}/success`} className="mt-4 inline-block">
            <Button>View ticket</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between">
            <h1 className="text-xl font-extrabold text-slate-900">Complete your payment</h1>
            {minutesLeft !== null && booking.status === "PENDING" && (
              <Badge variant={minutesLeft > 5 ? "info" : "warning"}>
                <Timer className="h-3.5 w-3.5" /> Seats held ~{minutesLeft} min
              </Badge>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-[1fr_320px]">
            {/* Method picker */}
            <Card>
              <h2 className="mb-4 text-sm font-bold text-slate-900">Choose a payment method</h2>
              <div className="space-y-2.5" role="radiogroup" aria-label="Payment method">
                {METHODS.map((m) => (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={method === m.id}
                    onClick={() => setMethod(m.id)}
                    className={clsx(
                      "flex w-full items-center gap-3.5 rounded-xl border-2 p-3.5 text-left transition-all",
                      method === m.id ? "border-brand-500 bg-brand-50/50 ring-1 ring-brand-200" : "border-slate-200 hover:border-brand-300",
                    )}
                  >
                    <span className={clsx("flex h-10 w-10 items-center justify-center rounded-lg", method === m.id ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-slate-500")}>
                      <m.icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-slate-800">{m.label}</span>
                      <span className="block text-xs text-slate-400">{m.note}</span>
                    </span>
                    <span className={clsx("ml-auto h-4 w-4 rounded-full border-2", method === m.id ? "border-brand-600 bg-brand-600 ring-2 ring-inset ring-white" : "border-slate-300")} aria-hidden />
                  </button>
                ))}
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Payments are processed by a signature-verified gateway. TravelSaver never stores card details; the booking
                confirms only after the server verifies the gateway response.
              </p>
            </Card>

            {/* Summary */}
            <aside>
              <Card className="border-brand-200">
                <h2 className="text-sm font-bold text-slate-900">Booking summary</h2>
                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Reference</dt><dd className="font-mono font-bold text-slate-800">{booking.ref}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Type</dt><dd className="font-semibold text-slate-800">{modeLabel(booking.mode)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Route</dt><dd className="text-right font-semibold text-slate-800">{booking.from} → {booking.to}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Travel</dt><dd className="text-right font-semibold text-slate-800">{prettyDate(booking.travelDate)} {prettyTime(booking.departureTime)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Title</dt><dd className="text-right font-semibold text-slate-800">{booking.title}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Status</dt><dd><StatusBadge status={booking.status} /></dd></div>
                </dl>
                {booking.seatNumbers.length > 0 && (
                  <p className="mt-3 text-[11px] text-slate-400">Seats: {booking.seatNumbers.join(", ")}</p>
                )}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-slate-700">Amount due</span>
                    <span className="text-2xl font-extrabold text-slate-900">{inr(booking.amount)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">as computed by the server — never the client</p>
                </div>
                <Button block className="mt-4" onClick={() => pay.mutate()} loading={pay.isPending}>
                  <Lock className="h-4 w-4" /> Pay {inr(booking.amount)}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> 256-bit secure · signature-verified
                </p>
              </Card>
              <p className="mt-3 text-center text-[11px] text-slate-400">Hold expires {prettyDateTime(booking.payableBy)}</p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense>
      <PaymentInner />
    </Suspense>
  );
}
