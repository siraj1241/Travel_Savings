import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";

/** Meel 404 — branded, useful, honest about the wrong turn. */
export default function NotFound() {
  return (
    <div className="wrap flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-honey-100 text-honey-700">
        <Compass className="h-8 w-8" />
      </span>
      <h1 className="mt-5 text-h1">Wrong turn on the map</h1>
      <p className="muted mt-3 max-w-md text-body leading-relaxed">
        This page doesn&apos;t exist — the link may be old, or the trip was cancelled. Every road below still works.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-field bg-honey-400 px-5 py-3 text-body font-bold text-ink shadow-card transition-colors hover:bg-honey-300"
        >
          <Home className="h-4 w-4" /> Back to home
        </Link>
        <Link
          href="/search/bus"
          className="flex items-center gap-2 rounded-field border border-stone-dark bg-paper-card px-5 py-3 text-body font-bold text-ink transition-colors hover:border-ink"
        >
          <Search className="h-4 w-4" /> Search a trip
        </Link>
      </div>
    </div>
  );
}
