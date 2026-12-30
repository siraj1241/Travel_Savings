import { Car, Bus, TrainFront, Plane, Target, HeartHandshake, Users } from "lucide-react";

export const metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <div className="container-app max-w-3xl py-12">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-600">About us</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
        Travel should be honest, affordable and fun.
      </h1>
      <p className="mt-4 text-sm leading-7 text-slate-600">
        TravelSaver started with a simple irritation: every travel app showed the same bus, the same price and the
        same &ldquo;only 2 seats left&rdquo; — and none of it was true. We built the platform we wanted as travellers:
        live inventory, clearly-labelled indicative data, zero driver commission and refunds that actually arrive.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {[
          { icon: Bus, label: "Buses", text: "Live seat maps, verified operators" },
          { icon: TrainFront, label: "Trains", text: "Indicative availability, honest CNF/RAC/WL" },
          { icon: Plane, label: "Flights", text: "Transparent fares incl. taxes" },
          { icon: Car, label: "Carpool", text: "0% commission for drivers" },
        ].map((m) => (
          <div key={m.label} className="card p-4 text-center">
            <m.icon className="mx-auto h-6 w-6 text-brand-600" />
            <p className="mt-2 text-sm font-bold text-slate-800">{m.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        <div className="card p-5">
          <Target className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Our mission</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Make every Indian journey comparable in one honest app — from a ₹120 chair car seat to a business-class flight.
          </p>
        </div>
        <div className="card p-5">
          <HeartHandshake className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Fair by design</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Carpool drivers keep 100% of the seat price. Travellers see the same price we do — no drip pricing at checkout.
          </p>
        </div>
        <div className="card p-5">
          <Users className="h-6 w-6 text-brand-600" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">Community first</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Phone-verified profiles, in-app chat and two-way reviews keep carpooling safe and social.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-2xl bg-slate-900 p-8 text-center text-white">
        <p className="text-lg font-bold">2M+ travellers · 40K+ drivers · 500+ routes daily</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
          Built in Bengaluru by a team that commutes NH-48 every weekend. We feel every pothole personally.
        </p>
      </div>
    </div>
  );
}
