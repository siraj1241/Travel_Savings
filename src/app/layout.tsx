import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "TravelSaver — Buses, Trains, Flights & Carpool Rides",
    template: "%s · TravelSaver",
  },
  description:
    "Compare live buses, trains, flights and zero-commission carpool rides. Plan trips with an AI assistant that quotes only real inventory.",
  keywords: ["bus booking", "train booking", "flight booking", "carpooling", "ride sharing", "travel India"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
