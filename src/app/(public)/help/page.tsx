import Link from "next/link";
import { BookOpen, XCircle, Car, ShieldCheck, ChevronRight, MessageCircle } from "lucide-react";
import { HELP_TOPICS, FAQS } from "@/constants/content";

export const metadata = { title: "Help & support — meel" };

const TOPIC_ICONS = [BookOpen, XCircle, Car, ShieldCheck];

export default function HelpPage() {
  return (
    <div className="wrap max-w-4xl msec">
      <h1 className="text-h1">Help &amp; support</h1>
      <p className="mt-2 max-w-xl text-body leading-relaxed text-ink-soft">
        Self-serve answers for bookings, cancellations, carpooling and account security — plus Ask Meel for anything else.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {HELP_TOPICS.map((topic, i) => {
          const Icon = TOPIC_ICONS[i % TOPIC_ICONS.length];
          return (
            <div key={topic.title} className="mcard p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-h4">{topic.title}</h2>
              <ul className="mt-2.5 space-y-2">
                {topic.articles.map((a) => (
                  <li key={a} className="flex items-center justify-between gap-2 text-small text-ink-soft">
                    {a}
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-10">
        <h2 className="text-h2">Top questions</h2>
        <div className="mt-4 space-y-2.5">
          {FAQS.slice(0, 6).map((f) => (
            <details key={f.q} className="mcard p-4">
              <summary className="cursor-pointer text-body font-semibold text-ink">{f.q}</summary>
              <p className="mt-2.5 text-body leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-col items-center gap-4 rounded-card bg-ink p-8 text-center text-paper-card">
        <MessageCircle className="h-8 w-8 text-meel-violet" />
        <div>
          <p className="text-h3">Still need a hand?</p>
          <p className="mx-auto mt-1 max-w-md text-body text-ink-faint">
            Ask Meel (the violet bubble) — it quotes live inventory and knows the refund rules — or raise a ticket.
          </p>
        </div>
        <Link href="/contact" className="rounded-field bg-paper-card px-6 py-3 text-body font-bold text-ink shadow-card transition-transform hover:scale-105">
          Raise a support ticket
        </Link>
      </div>
    </div>
  );
}
