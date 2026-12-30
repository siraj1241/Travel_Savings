"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Ticket, Car, Wallet, Undo2, Star, LifeBuoy, BarChart3, ScrollText, ShieldCheck, LogOut, Menu, X, ArrowLeft,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Avatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/lib/api-client";
import { clsx } from "clsx";

const NAV = [
  { href: "/admin", label: "Analytics", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/bookings", label: "Bookings", icon: Ticket },
  { href: "/admin/rides", label: "Rides", icon: Car },
  { href: "/admin/payments", label: "Payments", icon: Wallet },
  { href: "/admin/refunds", label: "Refunds", icon: Undo2 },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/complaints", label: "Complaints", icon: LifeBuoy },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText, superOnly: true },
];

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-meel-violetSoft text-[#5b3bbf]",
  ADMIN: "bg-honey-100 text-honey-800",
  OPERATIONS: "bg-meel-emeraldSoft text-[#0b6b4f]",
  SUPPORT: "bg-meel-roseSoft text-[#a33]",
  FINANCE: "bg-meel-skySoft text-[#1d4f91]",
  USER: "bg-stone-chip text-ink-soft",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => setNavOpen(false), [pathname]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/admin");
    if (!loading && user && user.role === "USER") router.replace("/unauthorized");
  }, [loading, user, router]);

  if (loading || !user || user.role === "USER") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper" aria-busy>
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-stone-dark border-t-honey-500" role="status" />
      </div>
    );
  }

  async function logout() {
    await api.post("/auth/logout");
    useAuthStore.getState().setUser(null);
    router.push("/");
  }

  const visibleNav = NAV.filter((n) => !n.superOnly || user.role === "SUPER_ADMIN" || user.role === "ADMIN");

  return (
    <div className="min-h-screen bg-paper">
      <div className="flex">
        {/* Sidebar */}
        <aside
          className={clsx(
            "fixed inset-y-0 left-0 z-50 w-64 flex-col bg-ink transition-transform lg:static lg:flex",
            navOpen ? "flex translate-x-0" : "hidden -translate-x-full lg:flex",
          )}
          aria-label="Admin navigation"
        >
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
            <Logo light />
            <button onClick={() => setNavOpen(false)} className="rounded-field p-1.5 text-ink-faint hover:bg-white/10 lg:hidden" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-3 scrollbar-thin">
            <Link href="/" className="mb-2 flex items-center gap-2 rounded-field px-3 py-2 text-small font-semibold text-ink-faint transition-colors hover:bg-white/10 hover:text-paper-card">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to site
            </Link>
            {visibleNav.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex items-center gap-2.5 rounded-field px-3.5 py-2.5 text-body font-semibold transition-colors",
                    active ? "bg-honey-400 text-ink" : "text-ink-faint hover:bg-white/10 hover:text-paper-card",
                  )}
                >
                  <item.icon className="h-4 w-4" /> {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-bold text-paper-card">{user.name}</p>
                <span className={clsx("mbadge mt-1", ROLE_COLORS[user.role] ?? "bg-white/10 text-ink-faint")}>
                  <ShieldCheck className="h-3 w-3" /> {user.role}
                </span>
              </div>
              <button onClick={logout} aria-label="Sign out" className="rounded-field p-2 text-ink-faint transition-colors hover:bg-white/10 hover:text-meel-rose">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-stone-line bg-paper-card px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setNavOpen(true)} className="rounded-field p-2 text-ink-soft hover:bg-stone-chip lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <p className="text-body font-bold text-ink">
                Admin console <span className="hidden font-normal text-ink-faint sm:inline">— access controlled by your role</span>
              </p>
            </div>
            <Link href="/dashboard" className="text-small font-bold text-ink hover:text-honey-600">
              Traveller view →
            </Link>
          </header>
          <main id="main" className="p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
