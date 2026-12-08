import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import TabBar from "./components/tab-bar";

const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const numerals = Big_Shoulders({ subsets: ["latin"], variable: "--font-numerals", display: "swap" });

export const metadata: Metadata = {
  title: "Training Tracker",
  description: "Suivi d'entraînement — Front Lever, HSPU et course à pied",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#121212",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`h-full antialiased ${body.variable} ${numerals.variable}`}>
      <body className="min-h-full flex flex-col pb-16">
        {children}
        <TabBar />
      </body>
    </html>
  );
}
