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

  if (isError) return <div className="wrap py-10"><ErrorState message="Booking not found or you're signed in with a different account." /></div>;

  return (
    <div className="wrap max-w-4xl py-8 sm:py-10">
      {isLoading || !booking ? (
        <Skeleton className="h-96" />
      ) : booking.paymentStatus === "PAID" ? (
        <Card className="p-8 text-center">
          <p className="text-h3 text-[#0b6b4f]">This booking is already paid ✓</p>
          <Link href={`/booking/${ref}/success`} className="mt-4 inline-block">
            <Button>View ticket</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between">
            <h1 className="text-h2">Complete your payment</h1>
            {minutesLeft !== null && booking.status === "PENDING" && (
              <Badge variant={minutesLeft > 5 ? "info" : "warning"}>
                <Timer className="h-3.5 w-3.5" /> Seats held ~{minutesLeft} min
              </Badge>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-[1fr_320px]">
            {/* Method picker */}
            <Card>
              <h2 className="mb-4 text-h4">Choose a payment method</h2>
              <div className="space-y-2.5" role="radiogroup" aria-label="Payment method">
                {METHODS.map((m) => (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={method === m.id}
                    onClick={() => setMethod(m.id)}
                    className={clsx(
                      "flex w-full items-center gap-3.5 rounded-field border-2 p-3.5 text-left transition-all",
                      method === m.id ? "border-honey-400 bg-honey-50/60" : "border-stone-line hover:border-stone-dark",
                    )}
                  >
                    <span className={clsx("flex h-10 w-10 items-center justify-center rounded-lg", method === m.id ? "bg-honey-100 text-honey-700" : "bg-stone-chip text-ink-soft")}>
                      <m.icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-body font-bold text-ink">{m.label}</span>
                      <span className="block text-tiny text-ink-faint">{m.note}</span>
                    </span>
                    <span className={clsx("ml-auto h-4 w-4 rounded-full border-2", method === m.id ? "border-honey-500 bg-honey-500 ring-2 ring-inset ring-paper-card" : "border-stone-dark")} aria-hidden />
                  </button>
                ))}
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-field bg-paper-deep p-3 text-tiny leading-relaxed text-ink-soft">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Payments are processed by a signature-verified gateway. meel never stores card details; the booking
                confirms only after the server verifies the gateway response.
              </p>
            </Card>

            {/* Summary */}
            <aside>
              <Card>
                <h2 className="text-h4">Booking summary</h2>
                <dl className="mt-4 space-y-2.5 text-small">
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Reference</dt><dd className="num font-bold text-ink">{booking.ref}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Type</dt><dd className="font-semibold text-ink">{modeLabel(booking.mode)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Route</dt><dd className="text-right font-semibold text-ink">{booking.from} → {booking.to}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Travel</dt><dd className="text-right font-semibold text-ink">{prettyDate(booking.travelDate)} {prettyTime(booking.departureTime)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Title</dt><dd className="text-right font-semibold text-ink">{booking.title}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-soft">Status</dt><dd><StatusBadge status={booking.status} /></dd></div>
                </dl>
                {booking.seatNumbers.length > 0 && (
                  <p className="mt-3 text-tiny text-ink-faint">Seats: {booking.seatNumbers.join(", ")}</p>
                )}
                <div className="mt-4 border-t border-stone-line pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-body font-semibold text-ink-soft">Amount due</span>
                    <span className="num text-h2">{inr(booking.amount)}</span>
                  </div>
                  <p className="mt-1 text-tiny text-ink-faint">as computed by the server — never the client</p>
                </div>
                <Button block className="mt-4" onClick={() => pay.mutate()} loading={pay.isPending}>
                  <Lock className="h-4 w-4" /> Pay {inr(booking.amount)}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-tiny text-ink-faint">
                  <ShieldCheck className="h-3.5 w-3.5 text-meel-emerald" /> 256-bit secure · signature-verified
                </p>
              </Card>
              <p className="mt-3 num text-center text-tiny text-ink-faint">Hold expires {prettyDateTime(booking.payableBy)}</p>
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
