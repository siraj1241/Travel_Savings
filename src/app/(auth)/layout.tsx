import { Logo } from "@/components/ui/logo";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex items-center justify-between px-5 py-4">
        <Logo />
        <Link href="/" className="text-sm font-semibold text-slate-500 transition-colors hover:text-brand-600">
          ← Back to home
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
      <p className="pb-6 text-center text-xs text-slate-400">
        Protected by JWT sessions · © {new Date().getFullYear()} TravelSaver
      </p>
    </main>
  );
}
