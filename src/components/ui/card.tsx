import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { HTMLAttributes } from "react";

/** Meel card — .mcard / .mcard-flush in globals. */
export function Card({
  className,
  flush,
  hoverable,
  padded,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { flush?: boolean; hoverable?: boolean; padded?: boolean }) {
  return (
    <div
      className={twMerge(
        clsx(flush ? "mcard-flush" : "mcard", hoverable && "cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lift", padded && "p-5"),
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Section header — reference .sechead (title + muted subtitle + action). */
export function SectionHead({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={twMerge("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-h2 text-ink">{title}</h2>
        {subtitle && <p className="muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Small labelled row group used across dashboards. */
export function CardHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3 border-b border-stone-line pb-3">
      <div>
        <h3 className="text-h4 text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-small text-ink-faint">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Legacy alias — older screens import CardHeader. */
export const CardHeader = CardHead;
