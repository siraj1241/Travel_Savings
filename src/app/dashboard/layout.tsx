"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Ticket, Car, UserRound, Heart, Bell, MessageSquare, Wallet, ShieldCheck, LogOut, Menu, X,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ChatWidget } from "@/components/ai/chat-widget";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/lib/api-client";
import { clsx } from "clsx";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/bookings", label: "My bookings", icon: Ticket },
  { href: "/dashboard/published-rides", label: "Published rides", icon: Car },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/travellers", label: "Saved travellers", icon: UserRound },
  { href: "/dashboard/favourites", label: "Favourites", icon: Heart },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/payments", label: "Payments & refunds", icon: Wallet },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/security", label: "Security", icon: ShieldCheck },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => setNavOpen(false), [pathname]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/dashboard");
  }, [loading, user, router]);

  if (loading || !user) {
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

  return (
    <>
      <Header />
      <div className="container-app flex gap-6 py-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block" aria-label="Dashboard navigation">
          <nav className="card sticky top-20 space-y-0.5 p-2.5">
            {NAV.map((item) => {
              const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                    active ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <item.icon className="h-4.5 h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </nav>
        </aside>

        {/* Mobile nav toggle */}
        <div className="contents lg:hidden">
          <button
            onClick={() => setNavOpen((v) => !v)}
            className="fixed bottom-5 left-5 z-40 flex h-12 items-center gap-2 rounded-full bg-slate-900 px-4 text-sm font-bold text-white shadow-lifted"
            aria-expanded={navOpen}
          >
            {navOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />} Menu
          </button>
          {navOpen && (
            <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setNavOpen(false)} aria-hidden>
              <nav className="absolute inset-y-0 left-0 w-64 overflow-y-auto bg-white p-4 animate-fade-in" aria-label="Dashboard navigation">
                {NAV.map((item) => (
                  <Link key={item.href} href={item.href} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                    <item.icon className="h-4 w-4" /> {item.label}
                  </Link>
                ))}
                <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </nav>
            </div>
          )}
        </div>

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <Footer />
      <ChatWidget />
    </>
  );
}
