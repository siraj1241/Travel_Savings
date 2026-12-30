import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const styles = {
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  error: "bg-red-50 text-red-700",
  info: "bg-brand-50 text-brand-700",
  neutral: "bg-slate-100 text-slate-600",
  accent: "bg-accent-50 text-accent-700",
} as const;

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: keyof typeof styles;
  className?: string;
}) {
  return <span className={twMerge(clsx("chip", styles[variant]), className)}>{children}</span>;
}

/** Status → badge variant mapping used across bookings and rides. */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, keyof typeof styles> = {
    CONFIRMED: "success",
    COMPLETED: "info",
    PENDING: "warning",
    ACCEPTED: "info",
    RAC: "warning",
    WAITLIST: "warning",
    REJECTED: "error",
    CANCELLED: "error",
    FAILED: "error",
    PAID: "success",
    REFUNDED: "info",
    PUBLISHED: "success",
    DRAFT: "neutral",
    FULL: "warning",
    AVAILABLE: "success",
    NOT_AVAILABLE: "error",
    PROCESSED: "success",
    ACTIVE: "success",
    SUSPENDED: "error",
    OPEN: "warning",
    IN_PROGRESS: "info",
    RESOLVED: "success",
  };
  return <Badge variant={map[status] ?? "neutral"}>{status.replaceAll("_", " ")}</Badge>;
}
