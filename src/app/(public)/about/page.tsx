import { Car, Bus, TrainFront, Plane, Target, HeartHandshake, Users } from "lucide-react";

export const metadata = { title: "About us — meel" };

export default function AboutPage() {
  return (
    <div className="wrap max-w-3xl msec">
      <p className="text-tiny font-bold uppercase tracking-[0.14em] text-honey-600">About us</p>
      <h1 className="mt-2 text-h1">Travel should be honest, affordable and fun.</h1>
      <p className="muted mt-4 text-[17px] leading-8">
        meel started with a simple irritation: every travel app showed the same bus, the same price and the same
        &ldquo;only 2 seats left&rdquo; — and none of it was true. We built the platform we wanted as travellers:
        live inventory, clearly-labelled indicative data, zero driver commission and refunds that actually arrive.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {[
          { icon: Bus, label: "Buses", text: "Live seat maps, verified operators" },
          { icon: TrainFront, label: "Trains", text: "Indicative availability, honest CNF/RAC/WL" },
          { icon: Plane, label: "Flights", text: "Transparent fares incl. taxes" },
          { icon: Car, label: "Carpool", text: "0% commission for drivers" },
        ].map((m) => (
          <div key={m.label} className="mcard p-4 text-center">
            <m.icon className="mx-auto h-6 w-6 text-honey-600" />
            <p className="mt-2 text-body font-bold text-ink">{m.label}</p>
            <p className="mt-1 text-small leading-relaxed text-ink-soft">{m.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        <div className="mcard p-5">
          <Target className="h-6 w-6 text-honey-600" />
          <h2 className="mt-3 text-h4">Our mission</h2>
          <p className="muted mt-1.5 text-body leading-relaxed">
            Make every Indian journey comparable in one honest app — from a ₹120 chair car seat to a business-class flight.
          </p>
        </div>
        <div className="mcard p-5">
          <HeartHandshake className="h-6 w-6 text-honey-600" />
          <h2 className="mt-3 text-h4">Fair by design</h2>
          <p className="muted mt-1.5 text-body leading-relaxed">
            Carpool drivers keep 100% of the seat price. Travellers see the same price we do — no drip pricing at checkout.
          </p>
        </div>
        <div className="mcard p-5">
          <Users className="h-6 w-6 text-honey-600" />
          <h2 className="mt-3 text-h4">Community first</h2>
          <p className="muted mt-1.5 text-body leading-relaxed">
            Phone-verified profiles, in-app chat and two-way reviews keep carpooling safe and social.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-card bg-ink p-8 text-center text-paper-card">
        <p className="num text-h3">Every road, rail and runway</p>
        <p className="mx-auto mt-2 max-w-md text-body text-ink-faint">
          Fares and trains from synced open data, car rides from the community. Built in Bengaluru by a team that
          commutes NH-48 every weekend — we feel every pothole personally.
        </p>
      </div>
    </div>
  );
}
