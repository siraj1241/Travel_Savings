import Link from "next/link";
import { BookOpen, XCircle, Car, ShieldCheck, ChevronRight, MessageCircle } from "lucide-react";
import { HELP_TOPICS, FAQS } from "@/constants/content";

export const metadata = { title: "Help & support" };

const TOPIC_ICONS = [BookOpen, XCircle, Car, ShieldCheck];

export default function HelpPage() {
  return (
    <div className="container-app max-w-4xl py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Help &amp; support</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
        Self-serve answers for bookings, cancellations, carpooling and account security — plus the AI assistant for anything else.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {HELP_TOPICS.map((topic, i) => {
          const Icon = TOPIC_ICONS[i % TOPIC_ICONS.length];
          return (
            <div key={topic.title} className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-slate-900">{topic.title}</h2>
              <ul className="mt-2.5 space-y-2">
                {topic.articles.map((a) => (
                  <li key={a} className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    {a}
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">Top questions</h2>
        <div className="mt-4 space-y-2.5">
          {FAQS.slice(0, 6).map((f) => (
            <details key={f.q} className="card p-4">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800">{f.q}</summary>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-500">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl bg-brand-600 p-8 text-center text-white">
        <MessageCircle className="h-8 w-8" />
        <div>
          <p className="text-lg font-bold">Still need a hand?</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-brand-100">
            Ask the AI assistant (bottom-right bubble) — it quotes live inventory and knows the refund rules — or raise a ticket.
          </p>
        </div>
        <Link href="/contact" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-700 transition-transform hover:scale-105">
          Raise a support ticket
        </Link>
      </div>
    </div>
  );
}
