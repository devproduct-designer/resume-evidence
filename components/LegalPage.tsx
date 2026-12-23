import type { ReactNode } from "react";
import AppHeader from "./AppHeader";
import BackButton from "./BackButton";

// Shared layout for /privacy and /terms: the app header, one h1, a date, short sections.
// Uses the app's tokens and type scale. Mobile first: 16px sides, 640px wide on desktop.
export const LEGAL_LAST_UPDATED = "18 December 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main id="main" className="flex flex-1 justify-center px-4 py-8 sm:px-9 sm:py-12">
        <article className="w-full max-w-[640px]">
          <BackButton />
          <h1 className="mt-4 text-2xl font-medium text-primary sm:text-[32px] sm:leading-10">{title}</h1>
          <p className="mt-2 text-sm text-secondary">Last updated: {LEGAL_LAST_UPDATED}</p>
          <div className="mt-8 flex flex-col gap-8">{children}</div>
        </article>
      </main>
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-medium text-primary">{title}</h2>
      <div className="mt-2 flex flex-col gap-2 text-base leading-6 text-secondary">{children}</div>
    </section>
  );
}

// The contact email: NEXT_PUBLIC_CONTACT_EMAIL, or Dev's address when it isn't set (Dev, 19 Dec).
export const DEFAULT_CONTACT_EMAIL = "hey.dev.design@gmail.com";
export function contactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
}
export function ContactEmail() {
  const email = contactEmail();
  return (
    <a href={`mailto:${email}`} className="rounded-sm text-primary underline">
      {email}
    </a>
  );
}
