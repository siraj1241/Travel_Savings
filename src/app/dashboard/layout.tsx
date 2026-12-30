"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Ticket, Car, UserRound, Heart, Bell, MessageSquare, Wallet, ShieldCheck, LogOut,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ChatWidget } from "@/components/ai/chat-widget";
import { Avatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/lib/api-client";
import { clsx } from "clsx";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/bookings", label: "My bookings", icon: Ticket },
  { href: "/dashboard/favourites", label: "Favourites", icon: Heart },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
  { href: "/dashboard/published-rides", label: "Published rides", icon: Car },
  { href: "/dashboard/payments", label: "Payments", icon: Wallet },
  { href: "/dashboard/travellers", label: "Travellers", icon: UserRound },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile settings", icon: UserRound },
  { href: "/dashboard/security", label: "Security & app lock", icon: ShieldCheck },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/dashboard");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper-deep" aria-busy>
        <span className="h-8 w-8 animate-spin rounded-pill border-2 border-stone-dark border-t-honey-500" role="status" />
      </div>
    );
  }

  async function logout() {
    await api.post("/auth/logout");
    useAuthStore.getState().setUser(null);
    router.push("/");
  }

  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <>
      <Header />
      <div className="bg-paper-deep">
        {/* Mobile pill nav under the top bar */}
        <nav
          aria-label="Dashboard navigation"
          className="sticky top-16 z-40 border-b border-stone-line bg-paper-card/95 backdrop-blur lg:hidden"
        >
          <div className="flex gap-2 overflow-x-auto px-4 py-2.5 scrollbar-thin sm:px-6">
            {NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-3.5 py-2 text-small font-semibold transition-colors",
                    active ? "bg-honey-100 text-ink" : "text-ink-soft hover:bg-stone-chip hover:text-ink",
                  )}
                >
                  <item.icon className="h-4 w-4" /> {item.label}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-3.5 py-2 text-small font-semibold text-meel-rose transition-colors hover:bg-meel-roseSoft"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </nav>

        <div className="wrap flex gap-6 py-6 lg:gap-7 lg:py-8">
          {/* Desktop sidebar */}
          <aside className="hidden w-[260px] shrink-0 lg:block" aria-label="Dashboard navigation">
            <div className="mcard sticky top-20 p-4">
              <div className="flex items-center gap-3 border-b border-stone-line pb-4">
                <Avatar name={user.name} src={user.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-h4 text-ink">{user.name}</p>
                  <p className="truncate text-tiny text-ink-faint">{user.email}</p>
                </div>
              </div>
              <nav className="mt-3 space-y-1">
                {NAV.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={clsx(
                        "relative flex items-center gap-2.5 rounded-field px-3.5 py-2.5 text-body font-semibold transition-colors",
                        active ? "bg-honey-100 text-ink" : "text-ink-soft hover:bg-stone-chip hover:text-ink",
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-pill bg-honey-400"
                        />
                      )}
                      <item.icon className={clsx("h-4 w-4 shrink-0", active && "text-honey-600")} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-3 border-t border-stone-line pt-3">
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2.5 rounded-field px-3.5 py-2.5 text-body font-semibold text-meel-rose transition-colors hover:bg-meel-roseSoft"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </div>
          </aside>

          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
      <Footer />
      <ChatWidget />
    </>
  );
}
