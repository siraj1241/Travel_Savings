import { Hourglass } from "lucide-react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";

export default function SessionExpiredPage() {
  return (
    <AuthShell title="Your session expired" subtitle="You were signed out after a period of inactivity. For your safety, please sign in again.">
      <div className="flex flex-col items-center gap-4 py-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
          <Hourglass className="h-8 w-8" />
        </span>
        <Link href="/login" className="w-full">
          <Button block>Sign in again</Button>
        </Link>
        <Link href="/" className="text-sm font-semibold text-brand-600 hover:underline">
          Continue browsing as guest →
        </Link>
      </div>
    </AuthShell>
  );
}
