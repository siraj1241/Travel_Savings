"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Menu, X, Bell, ChevronDown, LayoutDashboard, LogOut, Plane, Bus, TrainFront, Car, HelpCircle, Download, User as UserIcon, PlusCircle,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { clsx } from "clsx";

/**
 * Meel header — logo + mode nav + Publish a ride, Log in (ghost) / Sign up
 * (dark), Download App, notifications and the profile menu when signed in.
 * On phones the nav collapses and the MobileTabBar takes over (layout).
 */
const NAV = [
  { href: "/search/bus", label: "Buses" },
  { href: "/search/train", label: "Trains" },
  { href: "/search/flight", label: "Flights" },
  { href: "/search/ride", label: "Car rides" },
  { href: "/rides/publish", label: "Publish a ride" },
  { href: "/download-app", label: "Download app" },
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
    <header className="sticky top-0 z-50 border-b border-stone-line/70 bg-white">
      <div className="wrap flex h-[68px] items-center justify-between gap-4 lg:h-[76px]">
        <div className="flex items-center gap-6 lg:gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center gap-1.5 rounded-field px-3 py-2 text-[15px] font-semibold transition-colors",
                  (item.href === "/download-app" ? pathname === item.href : pathname.startsWith(item.href))
                    ? "text-ink"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                {item.href === "/download-app" && <Download className="h-3.5 w-3.5" />}
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Desktop auth area */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-field bg-stone-chip" aria-label="Loading" />
          ) : user ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={`Notifications${notifData?.unread ? `, ${notifData.unread} unread` : ""}`}
                  className="relative rounded-field p-2.5 text-ink-soft transition-colors hover:bg-stone-chip"
                >
                  <Bell className="h-5 w-5" />
                  {(notifData?.unread ?? 0) > 0 && (
                    <span className="num absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-pill bg-meel-rose px-1 text-[10px] font-bold text-white">
                      {notifData!.unread}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-card border border-stone-line bg-paper-card shadow-lift animate-fade-up">
                    <div className="border-b border-stone-line px-4 py-3 text-h4">Notifications</div>
                    <div className="max-h-72 overflow-y-auto scrollbar-thin">
                      {(notifData?.notifications ?? []).slice(0, 6).map((n) => (
                        <div key={n.id} className={clsx("border-b border-stone-line/60 px-4 py-3", !n.read && "bg-honey-50/50")}>
                          <p className="text-h4 text-ink">{n.title}</p>
                          <p className="mt-0.5 text-small text-ink-soft">{n.body}</p>
                          <p className="num mt-1 text-tiny text-ink-faint">{timeAgo(n.createdAt)}</p>
                        </div>
                      ))}
                      {(notifData?.notifications ?? []).length === 0 && (
                        <p className="px-4 py-8 text-center text-body text-ink-faint">You&apos;re all caught up 🎉</p>
                      )}
                    </div>
                    <Link
                      href="/dashboard/notifications"
                      className="block bg-paper-deep px-4 py-2.5 text-center text-small font-bold text-ink hover:bg-stone-chip"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-field py-1.5 pl-1.5 pr-2.5 transition-colors hover:bg-stone-chip"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                >
                  <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                  <span className="max-w-28 truncate text-[15px] font-semibold text-ink">{user.name.split(" ")[0]}</span>
                  <ChevronDown className="h-4 w-4 text-ink-faint" />
                </button>
                {profileOpen && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-card border border-stone-line bg-paper-card py-1.5 shadow-lift animate-fade-up">
                    <div className="border-b border-stone-line px-4 py-2.5">
                      <p className="truncate text-h4 text-ink">{user.name}</p>
                      <p className="truncate text-small text-ink-faint">{user.email}</p>
                    </div>
                    {user.role !== "USER" && (
                      <Link href="/admin" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-body font-semibold text-ink hover:bg-stone-chip">
                        <LayoutDashboard className="h-4 w-4 text-ink-faint" /> Admin dashboard
                      </Link>
                    )}
                    <Link href="/dashboard" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-body font-semibold text-ink hover:bg-stone-chip">
                      <LayoutDashboard className="h-4 w-4 text-ink-faint" /> My dashboard
                    </Link>
                    <Link href="/dashboard/profile" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-body font-semibold text-ink hover:bg-stone-chip">
                      <UserIcon className="h-4 w-4 text-ink-faint" /> Profile settings
                    </Link>
                    <Link href="/dashboard/security" role="menuitem" className="flex items-center gap-2.5 px-4 py-2.5 text-body font-semibold text-ink hover:bg-stone-chip">
                      <Download className="h-4 w-4 text-ink-faint" /> Security &amp; app lock
                    </Link>
                    <button onClick={logout} role="menuitem" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-body font-semibold text-meel-rose hover:bg-meel-roseSoft">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm" className="!px-3 !text-[15px]">Log in</Button>
              </Link>
              <Link href="/register">
                <Button variant="dark" size="sm" className="!rounded-xl !px-5 !py-3 !text-[15px]">Sign up</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded-field p-2.5 text-ink lg:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-stone-line bg-paper-card px-4 pb-5 pt-2 shadow-lift lg:hidden animate-fade-in">
          {user ? (
            <div className="flex items-center gap-3 border-b border-stone-line py-3.5">
              <Avatar name={user.name} src={user.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate text-h4 text-ink">{user.name}</p>
                <p className="truncate text-small text-ink-faint">{user.email}</p>
              </div>
            </div>
          ) : null}
          <nav className="divide-y divide-stone-line/60" aria-label="Mobile">
            {[
              { href: "/search/bus", label: "Buses", icon: Bus },
              { href: "/search/train", label: "Trains", icon: TrainFront },
              { href: "/search/flight", label: "Flights", icon: Plane },
              { href: "/search/ride", label: "Car rides", icon: Car },
              { href: "/rides/publish", label: "Publish a ride", icon: PlusCircle },
              { href: "/download-app", label: "Download app", icon: Download },
              { href: "/help", label: "Help and support", icon: HelpCircle },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 py-3 text-[15px] font-semibold text-ink">
                <item.icon className="h-5 w-5 text-honey-500" /> {item.label}
              </Link>
            ))}
          </nav>
          {user ? (
            <div className="mt-3 space-y-2">
              <Link href="/dashboard" className="block">
                <Button variant="out" block size="sm">My dashboard</Button>
              </Link>
              {user.role !== "USER" && (
                <Link href="/admin" className="block">
                  <Button variant="out" block size="sm">Admin dashboard</Button>
                </Link>
              )}
              <Button variant="ghost" block size="sm" className="!text-meel-rose" onClick={logout}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </div>
          ) : (
            <div className="mt-4 flex gap-2.5">
              <Link href="/login" className="flex-1">
                <Button variant="out" block size="sm">Log in</Button>
              </Link>
              <Link href="/register" className="flex-1">
                <Button variant="dark" block size="sm">Sign up</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
