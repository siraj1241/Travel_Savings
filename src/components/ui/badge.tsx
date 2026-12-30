import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const styles = {
  success: "bg-meel-emeraldSoft text-[#0b6b4f]",
  warning: "bg-honey-100 text-honey-800",
  error: "bg-meel-roseSoft text-[#a33]",
  info: "bg-meel-skySoft text-[#1d4f91]",
  neutral: "bg-stone-chip text-ink-soft",
  violet: "bg-meel-violetSoft text-[#5b3bbf]",
  /* accent — legacy alias used by older screens; renders as Meel honey. */
  accent: "bg-honey-100 text-honey-800",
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
  return <span className={twMerge(clsx("mbadge", styles[variant]), className)}>{children}</span>;
}

/** Status → Meel badge variant mapping for bookings / rides / payments. */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, keyof typeof styles> = {
    CONFIRMED: "success",
    COMPLETED: "success",
    PAID: "success",
    PROCESSED: "success",
    ACTIVE: "success",
    AVAILABLE: "success",
    RESOLVED: "success",
    ACCEPTED: "info",
    IN_PROGRESS: "info",
    PUBLISHED: "success",
    PENDING: "warning",
    RAC: "warning",
    WAITLIST: "warning",
    FULL: "warning",
    OPEN: "warning",
    DRAFT: "neutral",
    REJECTED: "error",
    CANCELLED: "error",
    FAILED: "error",
    NOT_AVAILABLE: "error",
    SUSPENDED: "error",
    REFUNDED: "info",
  };
  return <Badge variant={map[status] ?? "neutral"}>{status.replaceAll("_", " ")}</Badge>;
}
