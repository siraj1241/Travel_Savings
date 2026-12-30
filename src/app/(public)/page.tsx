import { Hero } from "@/components/home/hero";
import { PopularRoutes, PopularDestinations, FeaturedRides } from "@/components/home/popular-sections";
import { WhyUs, Packages, Testimonials, FaqSection } from "@/components/home/trust-sections";
import { Sparkles } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PopularRoutes />
      <FeaturedRides />
      <PopularDestinations />
      <Packages />
      <WhyUs />

      {/* AI assistant banner */}
      <section className="container-app py-12" aria-labelledby="ai-banner">
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 px-6 py-10 text-center sm:px-12">
          <div
            aria-hidden
            className="absolute inset-0 opacity-30"
            style={{ backgroundImage: "radial-gradient(circle at 20% 30%, rgba(51,128,251,.5), transparent 45%), radial-gradient(circle at 80% 60%, rgba(255,159,10,.35), transparent 45%)" }}
          />
          <div className="relative">
            <span className="chip mx-auto bg-white/10 text-white">
              <Sparkles className="h-3.5 w-3.5" /> Meet your AI copilot
            </span>
            <h2 id="ai-banner" className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              “Find me a bus from Bangalore to Chennai”
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              The assistant plans 3-day itineraries, compares the cheapest routes across all four travel modes and
              answers refund questions — quoting only real, live inventory. Tap the chat bubble and try it.
            </p>
            <Link
              href="/help"
              className="mt-6 inline-flex rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-900 transition-transform hover:scale-105"
            >
              What the assistant can do
            </Link>
          </div>
        </div>
      </section>

      <Testimonials />
      <FaqSection />
    </>
  );
}
