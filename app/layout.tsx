import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppFooter from "@/components/AppFooter";
import DemoModeStrip from "@/components/DemoModeStrip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Resume Evidence",
  description:
    "See which job requirements your own resume already shows, line by line.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-page text-primary" suppressHydrationWarning>
        {/*
          The page brings its own header + <main> (StartFlow), because the
          header's Start over button depends on which screen is showing.
          <main> uses flex-1 to grow, so the footer stays at the bottom.
        */}
        {/* Mock mode only: "Demo mode: answers here come from sample data…" */}
        <DemoModeStrip />
        {children}
        <AppFooter />
      </body>
    </html>
  );
}
