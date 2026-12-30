/** Indian-locale currency helpers (INR). */

export function inr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function splitFare(base: number, taxesRate = 0.12) {
  return { base, taxes: Math.round(base * taxesRate), total: base + Math.round(base * taxesRate) };
}

/**
 * Standard tiered cancellation charge used by bus/train/flight bookings.
 * Refund = amount - charge.
 */
export function cancellationCharge(amount: number, hoursBeforeDeparture: number): number {
  if (hoursBeforeDeparture <= 2) return amount; // no refund within 2h
  if (hoursBeforeDeparture <= 12) return Math.round(amount * 0.5);
  if (hoursBeforeDeparture <= 48) return Math.round(amount * 0.25);
  return Math.round(amount * 0.1);
}
