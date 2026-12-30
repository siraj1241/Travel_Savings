import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { Facebook, Instagram, Twitter, Mail, Phone, MapPin } from "lucide-react";

const COLUMNS = [
  {
    title: "Travel",
    links: [
      { label: "Bus tickets", href: "/search/bus" },
      { label: "Train tickets", href: "/search/train" },
      { label: "Flight booking", href: "/search/flight" },
      { label: "Carpool rides", href: "/search/ride" },
      { label: "Publish a ride", href: "/rides/publish" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Help & support", href: "/help" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms & conditions", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-900 text-slate-400">
      <div className="container-app grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            One app for buses, trains, flights and zero-commission carpool rides across India.
            Live inventory, honest availability and refunds without the runaround.
          </p>
          <div className="mt-5 space-y-2 text-sm">
            <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-brand-400" /> 24×7 support: +91 80-4000-1234</p>
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-brand-400" /> care@travelsaver.example</p>
            <p className="flex items-center gap-2.5"><MapPin className="h-4 w-4 text-brand-400" /> Koramangala, Bengaluru 560034</p>
          </div>
          <div className="mt-5 flex gap-2.5">
            {[Twitter, Instagram, Facebook].map((Icon, i) => (
              <span key={i} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-slate-800 text-slate-400 transition-colors hover:bg-brand-600 hover:text-white" aria-label="Social link">
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">{col.title}</h3>
            <ul className="space-y-2.5">
              {col.links.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="text-sm transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-slate-800">
        <div className="container-app flex flex-col items-center justify-between gap-2 py-5 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} TravelSaver Technologies Pvt. Ltd. All rights reserved.</p>
          <p>Made for travellers who hate fake availability.</p>
        </div>
      </div>
    </footer>
  );
}
