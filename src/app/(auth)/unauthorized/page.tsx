import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <AuthShell title="Access restricted" subtitle="You do not have permission to view this page. If you believe this is a mistake, contact support with your account email.">
      <div className="flex flex-col items-center gap-4 py-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <Link href="/dashboard" className="w-full">
          <Button block variant="secondary">Go to my dashboard</Button>
        </Link>
        <Link href="/" className="text-sm font-semibold text-brand-600 hover:underline">
          Back to home →
        </Link>
      </div>
    </AuthShell>
  );
}
