export const metadata = { title: "Terms & conditions" };

const SECTIONS = [
  {
    title: "1. Acceptance of terms",
    body: "By creating an account, searching, booking or publishing rides on TravelSaver, you agree to these terms. If you do not agree, please do not use the platform. These terms form an electronic record under the Information Technology Act, 2000.",
  },
  {
    title: "2. Accounts & eligibility",
    body: "You must be at least 18 years old to hold an account. You are responsible for the accuracy of your profile, the confidentiality of your password, and all activity under your login. One person, one account — duplicate accounts may be suspended.",
  },
  {
    title: "3. Bookings, fares and holds",
    body: "All fares are computed by TravelSaver from live inventory and shown inclusive of applicable taxes. Selecting seats holds them for 15 minutes; unpaid holds are released automatically. Train availability shown is indicative until the railway provider confirms at charting. A booking is confirmed only when TravelSaver verifies payment server-side.",
  },
  {
    title: "4. Cancellations & refunds",
    body: "Bus, train and flight bookings: 90% refund when cancelled 48+ hours before departure, 75% within 12–48 hours, 50% within 12 hours, and no refund inside 2 hours. Carpool bookings cancelled by the driver are refunded 100%. Refunds are initiated immediately and typically reflect within 5–7 business days.",
  },
  {
    title: "5. Carpooling rules",
    body: "Drivers keep 100% of the seat price and must hold a valid driving licence, insurance and registration for the listed vehicle. Passengers and drivers agree to treat each other with respect; smoking, intoxication and harassment lead to permanent bans. Reviews are only permitted for completed rides and may be moderated for abuse.",
  },
  {
    title: "6. Prohibited use",
    body: "You may not scrape inventory, resell seats commercially without a partnership agreement, attempt to double-book via concurrent requests, upload malicious files, or impersonate another person. We enforce rate limits and audit logs to protect platform integrity.",
  },
  {
    title: "7. Liability",
    body: "TravelSaver facilitates bookings with third-party operators and carpool drivers. We are not the carrier. Operator delays, cancellations and in-journey incidents are governed by the operator's own policies; our support team will assist in resolution. Platform liability is limited to the booking amount in question.",
  },
  {
    title: "8. Changes to terms",
    body: "We may update these terms; material changes are announced in-app at least 14 days in advance. Continued use after the effective date constitutes acceptance.",
  },
  {
    title: "9. Governing law",
    body: "These terms are governed by the laws of India. Courts at Bengaluru, Karnataka have exclusive jurisdiction.",
  },
];

export default function TermsPage() {
  return (
    <div className="container-app max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Terms &amp; conditions</h1>
      <p className="mt-2 text-xs text-slate-400">Last updated: 1 December 2026</p>
      <div className="mt-8 space-y-6">
        {SECTIONS.map((s) => (
          <section key={s.title} className="card p-5">
            <h2 className="text-sm font-bold text-slate-900">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
