import type { Metadata } from "next";
import { PRIVACY_COOKIE_LINE } from "@/components/AppFooter";
import { ContactEmail, LegalPage, LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy · Resume Evidence" };

// NEW screen (Dev designs it later). Plain words; every line must stay true to the code.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy">
      <LegalSection title="Your job post and resume">
        <p>
          To run a check, your job post and resume are sent to our AI provider, Anthropic. They are used only to run the check. We
          don&apos;t store them.
        </p>
        <p>
          You can hide your phone number and email before the AI reads your resume. They are put back in your final resume.
        </p>
        <p>Your PDF is made in your browser. It isn&apos;t sent to us.</p>
      </LegalSection>

      <LegalSection title="The cookie">
        <p>{PRIVACY_COOKIE_LINE}</p>
      </LegalSection>

      <LegalSection title="Anonymous counts">
        <p>We keep anonymous counts, like how many checks were started, how many PDFs were downloaded and how much feedback was sent. They are numbers only.</p>
      </LegalSection>

      <LegalSection title="Feedback">
        <p>
          If you send feedback, we store your rating, your comment, the date, and your email only if you give it. Your feedback is
          deleted after 1 year.
        </p>
        <p>
          To delete your feedback sooner, write to <ContactEmail />.
        </p>
      </LegalSection>

      <LegalSection title="Who processes this data">
        <p>Our hosting (Vercel) and our database (Upstash) process this data for us.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          <ContactEmail />
        </p>
      </LegalSection>
    </LegalPage>
  );
}
