import Link from "next/link";

/**
 * meel wordmark — the banana mark from the provided asset pack plus the
 * lowercase wordmark, exactly as the reference header/footer render it.
 */
export function Logo({ light = false, compact = false, size = "md" }: { light?: boolean; compact?: boolean; size?: "sm" | "md" | "lg" }) {
  const mark = { sm: "h-6 w-6", md: "h-8 w-8", lg: "h-10 w-10" }[size];
  const word = { sm: "text-lg", md: "text-[22px]", lg: "text-2xl" }[size];
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="meel home">
      <span className={`${mark} shrink-0 overflow-hidden rounded-full ring-1 ring-stone-line`}>
        {/* meel banana mark — supplied asset */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/banana.png" alt="" className="h-full w-full object-cover" />
      </span>
      {!compact && (
        <span className={`${word} font-extrabold lowercase tracking-tight ${light ? "text-white" : "text-ink"}`}>
          meel
        </span>
      )}
    </Link>
  );
}
