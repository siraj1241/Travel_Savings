export const metadata = { title: "Privacy policy" };

const SECTIONS = [
  {
    title: "1. What we collect",
    body: "Account data (name, email, phone number, password hash), booking details (passenger names, travel documents where required by operators), payment metadata (gateway order and payment IDs — never full card numbers), device data for rate limiting and security, and AI-assistant messages you send us.",
  },
  {
    title: "2. How we use it",
    body: "To operate bookings, verify accounts with OTPs, coordinate carpool pickups through in-app chat, process refunds, prevent fraud and double-booking, personalise travel suggestions, and send transactional notifications. Marketing emails are opt-in only.",
  },
  {
    title: "3. What we never do",
    body: "We never sell your personal data. We never expose API keys, passwords or full payment credentials to the frontend — authentication uses HttpOnly signed cookies. We never reveal whether an email is registered when you request a password reset.",
  },
  {
    title: "4. AI assistant data",
    body: "Messages you send the assistant are stored per conversation so it can maintain context, and can be deleted by you at any time. Assistant answers are generated from live platform inventory, not your personal data beyond what is needed to help you.",
  },
  {
    title: "5. Sharing with operators",
    body: "To complete a booking we share strictly necessary passenger details with the bus, railway or flight provider, and with the carpool driver you book (name, pickup point, phone number on request). Providers must handle data under applicable Indian law.",
  },
  {
    title: "6. Your rights",
    body: "You can view, correct or export your profile data, delete saved travellers, deactivate or permanently delete your account (after active bookings are resolved), and clear any AI conversation. Deletion removes personal data from active systems within 30 days.",
  },
  {
    title: "7. Security",
    body: "Passwords are hashed with bcrypt. Refresh tokens are hashed and rotated on use. Admin actions are audit-logged. All state-changing APIs validate input server-side and verify booking ownership on every request.",
  },
  {
    title: "8. Contact",
    body: "Privacy questions or data requests: care@travelsaver.example. We respond within 72 hours.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="container-app max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Privacy policy</h1>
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
