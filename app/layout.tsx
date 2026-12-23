import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppFooter from "@/components/AppFooter";
import DemoModeStrip from "@/components/DemoModeStrip";
import { PRODUCT_NAME } from "@/lib/product";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION = "See which job requirements your own resume already shows, line by line.";

export const metadata: Metadata = {
  // Other pages give only their own name: "Privacy" → "Privacy · Proofline"
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  applicationName: PRODUCT_NAME,
  description: DESCRIPTION,
  // What a shared link shows (WhatsApp, LinkedIn, Slack…)
  openGraph: { title: PRODUCT_NAME, siteName: PRODUCT_NAME, description: DESCRIPTION, type: "website" },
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
