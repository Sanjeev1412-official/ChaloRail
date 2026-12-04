import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import {
  Instrument_Serif,
  Plus_Jakarta_Sans,
  Montserrat,
  Inter,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { SearchTransitionLayer } from "@/components/common/SearchTransitionLayer";
import { DevToolsGuard } from "@/components/common/DevToolsGuard";

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const montserrat = Montserrat({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ChaloRail — See Your Seat. Own Your Journey.",
  description:
    "Indian Railways train search and synced 2D/3D seat-selection platform featuring Smart Seat Recommender, First-Person 3D berth walkthroughs, Live PNR 3D inspection, and ConfirmTkt handoff.",
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${montserrat.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="relative min-h-full flex flex-col overflow-x-hidden bg-[#FAF9F6] text-[#141414] selection:bg-[#141414]/10 selection:text-[#141414]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_85%_55%_at_50%_0%,#FFFFFF_0%,#FAF9F6_58%,#F3F1EB_100%)]"
        />
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 w-full" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="relative z-10 flex-1 flex flex-col">{children}</main>
        <SearchTransitionLayer />
        <DevToolsGuard />
      </body>
    </html>
  );
}
