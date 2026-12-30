"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Menu, X, Bell, ChevronDown, LayoutDashboard, LogOut, Plane, Bus, TrainFront, Car, MapPin, HelpCircle, Info, User as UserIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { api, qs } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { clsx } from "clsx";

const NAV = [
  { href: "/search/bus", label: "Buses", icon: Bus },
  { href: "/search/train", label: "Trains", icon: TrainFront },
  { href: "/search/flight", label: "Flights", icon: Plane },
  { href: "/search/ride", label: "Carpool", icon: Car },
];

const MOBILE_EXTRA = [
  { href: "/rides/publish", label: "Publish a ride", icon: Car },
  { href: "/about", label: "About us", icon: Info },
  { href: "/help", label: "Help & support", icon: HelpCircle },
];

export function Header() {
  const { user, loading } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const { data: notifData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<{ notifications: { id: string; title: string; body: string; read: boolean; createdAt: string }[]; unread: number }>("/notifications"),
    enabled: !!user,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function logout() {
    await api.post("/auth/logout");
    useAuthStore.getState().setUser(null);
    router.push("/");
  }

  const isLanding = pathname === "/";

  return (
    <header className={clsx("sticky top-0 z-50 w-full border-b transition-shadow", isLanding ? "border-transparent bg-transparent" : "border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80")}>
      <div className={clsx(isLanding && "bg-brand-600")}>
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <div className={clsx("flex items-center gap-8", isLanding && "text-white")}>
            <Logo light={isLanding} />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                    isLanding ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-slate-100 hover:text-brand-600",
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/rides/publish"
                className={clsx(
                  "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                  isLanding ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-slate-100 hover:text-brand-600",
                )}
              >
                Publish a ride
              </Link>
            </nav>
          </div>

          {/* Desktop auth area */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {loading ? (
              <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-200/60" aria-label="Loading" />
            ) : user ? (
              <>
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label={`Notifications${notifData?.unread ? `, ${notifData.unread} unread` : ""}`}
                    className={clsx(
                      "relative rounded-xl p-2.5 transition-colors",
                      isLanding ? "text-white hover:bg-white/10" : "text-slate-500 hover:bg-slate-100",
                    )}
                  >
                    <Bell className="h-5 w-5" />
                    {(notifData?.unread ?? 0) > 0 && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {notifData!.unread}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lifted animate-fade-up">
                      <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-800">Notifications</div>
                      <div className="max-h-72 overflow-y-auto scrollbar-thin">
                        {(notifData?.notifications ?? []).slice(0, 6).map((n) => (
                          <div key={n.id} className={clsx("border-b border-slate-50 px-4 py-3", !n.read && "bg-brand-50/40")}>
                            <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{n.body}</p>
                            <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
                          </div>
                        ))}
                        {(notifData?.notifications ?? []).length === 0 && (
                          <p className="px-4 py-8 text-center text-sm text-slate-400">You&apos;re all caught up 🎉</p>
                        )}
                      </div>
                      <Link
                        href="/dashboard/notifications"
                        className="block bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-brand-600 hover:bg-slate-100"
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>

                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileOpen((v) => !v)}
                    className={clsx(
                      "flex items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-2.5 transition-colors",
                      isLanding ? "hover:bg-white/10" : "hover:bg-slate-100",
                    )}
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                  >
                    <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                    <span className={clsx("max-w-28 truncate text-sm font-semibold", isLanding ? "text-white" : "text-slate-700")}>
                      {user.name.split(" ")[0]}
                    </span>
                    <ChevronDown className={clsx("h-4 w-4", isLanding ? "text-white/70" : "text-slate-400")} />
                  </button>
                  {profileOpen && (
                    <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lifted animate-fade-up">
                      <div className="border-b border-slate-100 px-4 py-2.5">
                        <p className="truncate text-sm font-bold text-slate-800">{user.name}</p>
                        <p className="truncate text-xs text-slate-400">{user.email}</p>
                      </div>
                      {user.role !== "USER" && (
                        <Link href="/admin" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                          <LayoutDashboard className="h-4 w-4 text-slate-400" /> Admin dashboard
                        </Link>
                      )}
                      <Link href="/dashboard" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                        <LayoutDashboard className="h-4 w-4 text-slate-400" /> My dashboard
                      </Link>
                      <Link href="/dashboard/profile" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                        <UserIcon className="h-4 w-4 text-slate-400" /> Profile settings
                      </Link>
                      <button onClick={logout} role="menuitem" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className={isLanding ? "text-white hover:bg-white/10 hover:text-white" : ""}>
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" variant={isLanding ? "secondary" : "primary"}>
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className={clsx("rounded-xl p-2.5 lg:hidden", isLanding ? "text-white hover:bg-white/10" : "text-slate-600 hover:bg-slate-100")}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-2 shadow-lifted lg:hidden animate-fade-in">
          {user ? (
            <div className="flex items-center gap-3 border-b border-slate-100 py-3.5">
              <Avatar name={user.name} src={user.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-800">{user.name}</p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
            </div>
          ) : null}
          <nav className="divide-y divide-slate-100" aria-label="Mobile">
            {[...NAV, ...MOBILE_EXTRA].map((item) => (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 py-3 text-sm font-medium text-slate-700">
                <item.icon className="h-5 w-5 text-brand-500" /> {item.label}
              </Link>
            ))}
          </nav>
          {user ? (
            <div className="mt-3 space-y-2">
              <Link href="/dashboard" className="block">
                <Button variant="secondary" block size="sm">
                  My dashboard
                </Button>
              </Link>
              {user.role !== "USER" && (
                <Link href="/admin" className="block">
                  <Button variant="outline" block size="sm">
                    Admin dashboard
                  </Button>
                </Link>
              )}
              <Button variant="ghost" block size="sm" className="text-red-600" onClick={logout}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </div>
          ) : (
            <div className="mt-4 flex gap-2.5">
              <Link href="/login" className="flex-1">
                <Button variant="secondary" block size="sm">Sign in</Button>
              </Link>
              <Link href="/register" className="flex-1">
                <Button block size="sm">Create account</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
