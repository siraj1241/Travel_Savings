import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { Download, Facebook, Instagram, Twitter, Mail, Phone, MapPin } from "lucide-react";

/**
 * Meel footer — reference columns: Travel / Drive / Company / Support,
 * plus the mandatory Download App entry.
 */
const COLUMNS = [
  {
    title: "Travel",
    links: [
      { label: "Buses", href: "/search/bus" },
      { label: "Trains", href: "/search/train" },
      { label: "Flights", href: "/search/flight" },
      { label: "Car rides", href: "/search/ride" },
      { label: "Download app", href: "/download-app" },
    ],
  },
  {
    title: "Drive",
    links: [
      { label: "Publish a ride", href: "/rides/publish" },
      { label: "Manage rides", href: "/dashboard/published-rides" },
      { label: "Messages", href: "/dashboard/messages" },
      { label: "Payments", href: "/dashboard/payments" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Admin login", href: "/login?next=/admin" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help and support", href: "/help" },
      { label: "Terms and conditions", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-stone-line bg-paper-deep">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="muted mt-4 max-w-sm text-body">
            Buses, trains, flights and shared car rides across India, in one place — with the full price first and
            nothing hidden until the last screen.
          </p>
          <div className="mt-5 space-y-2 text-body text-ink-soft">
            <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-honey-500" /> 24×7 support: +91 80-4000-1234</p>
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-honey-500" /> care@meel.example</p>
            <p className="flex items-center gap-2.5"><MapPin className="h-4 w-4 text-honey-500" /> Bengaluru, India</p>
          </div>
          <Link
            href="/download-app"
            className="mt-5 inline-flex items-center gap-2 rounded-field bg-ink px-4 py-2.5 text-small font-bold text-paper-card transition-colors hover:bg-ink-soft"
          >
            <Download className="h-4 w-4" /> Download the meel app
          </Link>
          <div className="mt-5 flex gap-2.5">
            {[Twitter, Instagram, Facebook].map((Icon, i) => (
              <span key={i} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-field bg-stone-chip text-ink-soft transition-colors hover:bg-ink hover:text-paper-card" aria-label="Social link">
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="mb-4 text-small font-bold uppercase tracking-[0.08em] text-ink">{col.title}</h3>
            <ul className="space-y-2.5">
              {col.links.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="text-body font-medium text-ink-soft transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-stone-line">
        <div className="wrap flex flex-col items-center justify-between gap-2 py-5 text-tiny text-ink-faint sm:flex-row">
          <p>© {new Date().getFullYear()} meel. Fares and availability come from live synced data.</p>
          <p>Every road, rail and runway.</p>
        </div>
      </div>
    </footer>
  );
}
