import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "meel — Every road, rail and runway",
    template: "%s · meel",
  },
  description:
    "Compare buses, trains and flights, or share a car with someone already going. Every journey in one place, with nothing hidden until the last screen.",
  keywords: ["bus booking", "train booking", "flight booking", "carpooling", "ride sharing", "travel India"],
  icons: { icon: [{ url: "/images/banana.png", type: "image/png" }] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen has-tabbar">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper-card"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
