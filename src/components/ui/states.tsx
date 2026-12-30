import { clsx } from "clsx";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={clsx("inline-block h-5 w-5 animate-spin rounded-full border-2 border-stone-dark border-t-honey-500", className)}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-field bg-stone-chip/80", className)} aria-hidden />;
}

/** Full-card skeleton used in search result lists. */
export function CardSkeleton() {
  return (
    <div className="mcard p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="mt-4 flex gap-8">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-20 rounded-pill" />
        <Skeleton className="h-6 w-24 rounded-pill" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-stone-dark bg-paper-deep/60 px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-honey-100 text-honey-700">{icon}</div>
      <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
      <p className="muted mt-1.5 max-w-sm text-body leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-meel-rose/25 bg-meel-roseSoft/60 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-meel-rose text-xl font-bold text-white">!</div>
      <h3 className="mt-3 text-base font-bold text-[#a33]">Something went wrong</h3>
      <p className="mt-1 max-w-sm text-small text-[#a33]">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-field border border-meel-rose/40 bg-paper-card px-4 py-2 text-small font-bold text-[#a33] transition-colors hover:bg-white"
        >
          Try again
        </button>
      )}
    </div>
  );
}
