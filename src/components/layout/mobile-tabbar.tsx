"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Ticket, PlusCircle, MessageSquare, UserRound } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { clsx } from "clsx";

/**
 * Mobile tab bar — the reference's bottom navigation on phones:
 * Home / Trips / Publish / Messages / Account. Fixed above the safe area.
 */
const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard/bookings", label: "Trips", icon: Ticket, auth: true },
  { href: "/rides/publish", label: "Publish", icon: PlusCircle, auth: true },
  { href: "/dashboard/messages", label: "Messages", icon: MessageSquare, auth: true },
  { href: "/dashboard", label: "Account", icon: UserRound, auth: true },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  // Admin console keeps its own full-screen layout without the tab bar.
  if (pathname.startsWith("/admin")) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-stone-line bg-paper-card/95 backdrop-blur lg:hidden"
      aria-label="Mobile navigation"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid h-16 grid-cols-5">
        {TABS.map((tab) => {
          const href = tab.auth && !user ? "/login" : tab.href;
          const active =
            (tab.href === "/" && pathname === "/") ||
            (tab.href !== "/" && (pathname === tab.href || pathname.startsWith(`${tab.href}/`)));
          return (
            <Link
              key={tab.label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "flex flex-col items-center justify-center gap-0.5 text-tiny font-bold",
                active ? "text-ink" : "text-ink-faint",
              )}
            >
              <span className={clsx("flex h-8 w-12 items-center justify-center rounded-pill transition-colors", active && tab.label === "Publish" ? "bg-honey-400" : active ? "bg-stone-chip" : "")}>
                <tab.icon className={clsx("h-5 w-5", active && tab.label === "Publish" && "text-ink")} />
              </span>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
