import Image from "next/image";
import Link from "next/link";
import {
  Download,
  QrCode,
  ShieldCheck,
  Fingerprint,
  PiggyBank,
  Ticket,
  Sparkles,
  Smartphone,
  Bell,
  WifiOff,
  ChevronLeft,
  Home,
  PlusCircle,
  MessageSquare,
  UserRound,
  ArrowRight,
} from "lucide-react";
import { SectionHead } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Download App — required on every nav surface (header, footer, mobile
 * drawer). Store URLs come from environment config; we never invent store
 * links. Unset links render an honest "Coming soon" state.
 */

const ANDROID_APP_URL = process.env.NEXT_PUBLIC_ANDROID_APP_URL ?? "";
const IOS_APP_URL = process.env.NEXT_PUBLIC_IOS_APP_URL ?? "";
const ANDROID_APK_URL = process.env.NEXT_PUBLIC_ANDROID_APK_URL ?? "";

const BENEFITS = [
  { icon: PiggyBank, title: "The full price first", text: "Fares with every tax and fee on the results card — even on a 5-inch screen." },
  { icon: Fingerprint, title: "Face ID & app lock", text: "Open meel with your fingerprint or face, and lock the app the moment you put it down." },
  { icon: Bell, title: "Live trip alerts", text: "Departure gates, delays and driver messages push straight to your lock screen." },
  { icon: WifiOff, title: "Tickets that travel", text: "Your e-tickets and passes live in the app — no signal needed at the gate." },
  { icon: ShieldCheck, title: "Refunds you can watch", text: "Track every refund from requested to credited, right from your trips." },
  { icon: Sparkles, title: "Ask Meel anywhere", text: "The assistant plans routes, budgets and itineraries from your pocket." },
];

/** Store badge — links only when a real URL is configured. */
function StoreBadge({
  href,
  store,
  line,
  icon,
}: {
  href: string;
  store: string;
  line: string;
  icon: React.ReactNode;
}) {
  if (!href) {
    return (
      <span className="flex cursor-not-allowed items-center gap-3 rounded-field border border-stone-dark bg-paper-deep px-5 py-3 opacity-70" aria-disabled>
        <span className="flex h-9 w-9 items-center justify-center rounded-field bg-stone-chip text-ink-soft">{icon}</span>
        <span>
          <span className="block text-tiny font-semibold uppercase tracking-wide text-ink-faint">{store}</span>
          <span className="block text-body font-bold text-ink-soft">Coming soon</span>
        </span>
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-field bg-ink px-5 py-3 text-paper-card shadow-card transition-transform hover:-translate-y-0.5 hover:shadow-lift"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-field bg-white/10">{icon}</span>
      <span>
        <span className="block text-tiny font-semibold uppercase tracking-wide opacity-70">{line}</span>
        <span className="block text-body font-bold">{store}</span>
      </span>
    </a>
  );
}

/** CSS-only phone preview — a miniature meel home, no fake screenshots. */
function PhonePreview() {
  return (
    <div className="mx-auto w-[280px]" aria-hidden>
      <div className="rounded-[36px] border-[10px] border-ink bg-paper-card shadow-pop">
        <div className="overflow-hidden rounded-[26px] bg-paper">
          {/* status bar */}
          <div className="flex items-center justify-between px-5 pt-3 text-tiny text-ink-soft">
            <span className="num font-bold">9:41</span>
            <span className="flex items-center gap-1">
              <span className="num text-ink-faint">5G</span>
              <span className="h-2.5 w-5 rounded-[3px] border border-ink-faint">
                <span className="block h-full w-3/4 rounded-[2px] bg-ink" />
              </span>
            </span>
          </div>
          {/* mini header */}
          <div className="flex items-center justify-between px-5 pt-2">
            <span className="flex items-center gap-1.5">
              <Image src="/images/banana.png" alt="" width={20} height={20} className="rounded-full" />
              <span className="text-h4 lowercase tracking-tight">meel</span>
            </span>
            <span className="flex gap-1 text-ink-faint">
              <Bell className="h-3.5 w-3.5" />
              <UserRound className="h-3.5 w-3.5" />
            </span>
          </div>
          {/* mini search */}
          <div className="px-5 pt-3">
            <div className="rounded-card border border-stone-line bg-paper-card p-2.5 shadow-card">
              <div className="flex gap-1.5">
                <span className="mbadge bg-honey-100 text-honey-800">Bus</span>
                <span className="mbadge bg-stone-chip text-ink-soft">Train</span>
                <span className="mbadge bg-stone-chip text-ink-soft">Flight</span>
                <span className="mbadge bg-stone-chip text-ink-soft">Car</span>
              </div>
              <div className="mt-2.5 flex items-center gap-2 rounded-field border border-stone-line bg-white/70 px-2.5 py-2 text-tiny font-semibold text-ink">
                Bengaluru <span className="text-ink-faint">→</span> Coorg
              </div>
              <div className="mt-1.5 flex items-center justify-center rounded-field bg-honey-400 py-2 text-tiny font-bold text-ink">
                <Download className="mr-1 h-3 w-3" /> Search
              </div>
            </div>
          </div>
          {/* mini ride card */}
          <div className="px-5 pt-3">
            <div className="rounded-card border border-stone-line bg-paper-card p-3 shadow-card">
              <div className="flex items-center justify-between text-tiny font-bold text-ink">
                <span className="num">06:30</span>
                <span className="num text-ink-faint">4h 25m · 256 km</span>
                <span className="num">10:55</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-tiny">
                <span className="text-ink-soft">Bengaluru → Coorg</span>
                <span className="num font-bold text-ink">₹355</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-stone-line pt-2 text-tiny">
                <span className="text-ink-soft">Arjun H. · Creta</span>
                <span className="mbadge bg-honey-100 text-honey-800">2 seats left</span>
              </div>
            </div>
          </div>
          {/* mini Ask Meel */}
          <div className="px-5 pt-3">
            <div className="flex items-center gap-2 rounded-pill bg-meel-violet px-3 py-2 text-tiny font-bold text-white shadow-card">
              <Sparkles className="h-3.5 w-3.5" /> Ask Meel
            </div>
          </div>
          {/* mini tabbar */}
          <div className="mt-4 flex items-center justify-between border-t border-stone-line bg-paper-card/95 px-6 pb-4 pt-2.5 text-ink-faint">
            <Home className="h-4 w-4 text-ink" />
            <Ticket className="h-4 w-4" />
            <PlusCircle className="h-4 w-4" />
            <MessageSquare className="h-4 w-4" />
            <UserRound className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DownloadAppPage() {
  return (
    <>
      {/* Heading + badges */}
      <section className="wrap grid items-center gap-10 pb-10 pt-10 sm:pt-14 lg:grid-cols-2">
        <div>
          <span className="mbadge bg-meel-violetSoft text-[#5b3bbf]">
            <Smartphone className="h-3.5 w-3.5" /> meel for phones
          </span>
          <h1 className="mt-4 text-h1 sm:text-h0">Download App</h1>
          <p className="muted mt-4 max-w-xl text-[17px] leading-relaxed">
            meel in your pocket — search buses, trains, flights and car rides, unlock with your fingerprint or face,
            and keep every ticket one tap away. The same full prices and honest availability, made for thumbs.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <StoreBadge
              href={ANDROID_APP_URL}
              store="Google Play"
              line="Get it on"
              icon={<Download className="h-[18px] w-[18px] text-honey-400" />}
            />
            <StoreBadge
              href={IOS_APP_URL}
              store="App Store"
              line="Download on the"
              icon={<Smartphone className="h-[18px] w-[18px] text-honey-400" />}
            />
          </div>
          {!ANDROID_APP_URL && !IOS_APP_URL && (
            <p className="mt-3 flex items-center gap-1.5 text-small text-ink-faint">
              <QrCode className="h-3.5 w-3.5" />
              Store listings are configured per deployment — scan the code below to open this page on your phone in the meantime.
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            <Badge variant="info" className="!normal-case">
              <Fingerprint className="h-3.5 w-3.5" /> Fingerprint &amp; Face ID unlock
            </Badge>
            <Badge variant="violet" className="!normal-case">
              <Sparkles className="h-3.5 w-3.5" /> Ask Meel built in
            </Badge>
            <Badge variant="success" className="!normal-case">
              <ShieldCheck className="h-3.5 w-3.5" /> App lock
            </Badge>
          </div>
        </div>
        <PhonePreview />
      </section>

      {/* QR + platform options */}
      <section className="msec bg-paper-deep" aria-labelledby="qr-heading">
        <div className="wrap">
          <SectionHead title="Scan and go" subtitle="Point your camera at the code — it opens this page on your phone" />
          <div className="grid gap-4 lg:grid-cols-3">
            {/* QR card */}
            <div className="mcard flex flex-col items-center p-6 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- local SVG QR asset, Image adds no value */}
              <img src="/images/app-qr.svg" alt="QR code linking to the meel download page" className="h-56 w-56 rounded-field border border-stone-line bg-white p-3" />
              <h3 id="qr-heading" className="mt-4 text-h3">
                meel on your phone
              </h3>
              <p className="muted mt-1.5 max-w-xs text-body">
                No app needed to start — the QR opens this page, and from there you can install once the store link for
                your device is live.
              </p>
              <Badge variant="neutral" className="num mt-4">
                travel-savings.vercel.app/download-app
              </Badge>
            </div>

            {/* Android card */}
            <div className="mcard flex flex-col p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-field bg-meel-emeraldSoft text-[#0b6b4f]">
                <Smartphone className="h-5 w-5" />
              </span>
              <h3 className="mt-3.5 text-h3">Android</h3>
              <p className="muted mt-1.5 text-body">
                Works on Android 8 and up. Fingerprint unlock uses your phone&apos;s own fingerprint sensor — meel never
                stores biometrics, the check happens on your device.
              </p>
              <div className="mt-4 space-y-2.5">
                <StoreBadge
                  href={ANDROID_APP_URL}
                  store="Google Play"
                  line="Get it on"
                  icon={<Download className="h-[18px] w-[18px] text-honey-400" />}
                />
                <div className="rounded-field border border-stone-dark bg-paper-deep px-4 py-3">
                  <p className="text-tiny font-semibold uppercase tracking-wide text-ink-faint">Direct APK</p>
                  {ANDROID_APK_URL ? (
                    <a href={ANDROID_APK_URL} className="mt-0.5 flex items-center gap-1 text-body font-bold text-ink hover:text-honey-600">
                      Download the APK <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="mt-0.5 text-small font-semibold text-ink-soft">Coming soon</p>
                  )}
                </div>
              </div>
              <p className="mt-auto pt-4 text-tiny text-ink-faint">
                Tip: you can also open meel in Chrome and use “Add to Home screen” — it installs like an app.
              </p>
            </div>

            {/* iOS card */}
            <div className="mcard flex flex-col p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-field bg-meel-skySoft text-[#1d4f91]">
                <Smartphone className="h-5 w-5" />
              </span>
              <h3 className="mt-3.5 text-h3">iPhone &amp; iPad</h3>
              <p className="muted mt-1.5 text-body">
                Works on iOS 15 and up. Face ID and Touch ID unlock through the same secure enclave that guards your
                passcode — your face and fingerprint never leave the device.
              </p>
              <div className="mt-4">
                <StoreBadge
                  href={IOS_APP_URL}
                  store="App Store"
                  line="Download on the"
                  icon={<Smartphone className="h-[18px] w-[18px] text-honey-400" />}
                />
              </div>
              <p className="mt-auto pt-4 text-tiny text-ink-faint">
                In the meantime, open the site in Safari, tap Share, then “Add to Home Screen”.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="msec" aria-labelledby="benefits">
        <div className="wrap">
          <SectionHead title="Why the app feels different" subtitle="The same honest booking, tuned for your pocket" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div key={b.title} className="mcard p-5 transition-shadow hover:shadow-lift">
                <span className="flex h-11 w-11 items-center justify-center rounded-field bg-honey-100 text-honey-700">
                  <b.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-h4">{b.title}</h3>
                <p className="muted mt-1.5 text-body leading-relaxed">{b.text}</p>
              </div>
            ))}
          </div>
          <div className="msec flex flex-col items-center gap-4 text-center">
            <p className="max-w-md text-body text-ink-soft">
              Store links are wired per deployment through environment config — meel never ships invented store URLs.
            </p>
            <Link href="/">
              <Button variant="out" size="sm">
                <ChevronLeft className="h-4 w-4" /> Back to booking
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
