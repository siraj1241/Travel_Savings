import { Logo } from "@/components/ui/logo";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-screen flex-col items-center bg-paper px-4 pb-12 pt-10 sm:pt-14">
      <Logo />
      <p className="muted mt-1 text-small">Every road, rail and runway.</p>
      <div className="mt-6 w-full max-w-md sm:mt-8">{children}</div>
      <nav className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-small">
        <Link href="/" className="font-semibold text-ink-soft transition-colors hover:text-ink">
          ← Back to home
        </Link>
        <Link href="/help" className="font-semibold text-ink-soft transition-colors hover:text-ink">
          Help and support
        </Link>
      </nav>
    </main>
  );
}
