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
  SUPER_ADMIN: "bg-violet-100 text-violet-700",
  ADMIN: "bg-brand-100 text-brand-700",
  OPERATIONS: "bg-emerald-100 text-emerald-700",
  SUPPORT: "bg-amber-100 text-amber-700",
  FINANCE: "bg-sky-100 text-sky-700",
  USER: "bg-slate-100 text-slate-600",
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50" aria-busy>
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" role="status" />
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
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        {/* Sidebar */}
        <aside
          className={clsx(
            "fixed inset-y-0 left-0 z-50 w-64 flex-col bg-slate-900 transition-transform lg:static lg:flex",
            navOpen ? "flex translate-x-0" : "hidden -translate-x-full lg:flex",
          )}
          aria-label="Admin navigation"
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
            <Logo light />
            <button onClick={() => setNavOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-3 scrollbar-thin">
            <Link href="/" className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white">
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
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                    active ? "bg-brand-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white",
                  )}
                >
                  <item.icon className="h-4 w-4" /> {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-slate-800 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{user.name}</p>
                <span className={clsx("chip mt-1", ROLE_COLORS[user.role] ?? "bg-slate-700 text-slate-300")}>
                  <ShieldCheck className="h-3 w-3" /> {user.role}
                </span>
              </div>
              <button onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-red-400">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setNavOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <p className="text-sm font-bold text-slate-800">
                Admin console <span className="hidden font-normal text-slate-400 sm:inline">— access controlled by your role</span>
              </p>
            </div>
            <Link href="/dashboard" className="text-xs font-semibold text-brand-600 hover:underline">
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
