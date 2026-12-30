import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <AuthShell
      title="Access restricted"
      subtitle="This area of meel is limited to staff roles — Operations, Support, Finance and Admin. Your account is signed in as a traveller, so this page stays locked. If you believe this is a mistake, contact support with your account email."
    >
      <div className="flex flex-col items-center gap-4 py-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-meel-roseSoft text-meel-rose">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <Link href="/dashboard" className="w-full">
          <Button variant="out" block>Go to my dashboard</Button>
        </Link>
        <Link href="/" className="text-body font-semibold text-honey-600 hover:underline">
          Back to home →
        </Link>
      </div>
    </AuthShell>
  );
}
