import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms · Resume Evidence" };

// NEW screen (Dev designs it later). Short and plain.
export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <LegalSection title="What this tool does">
        <p>This tool helps you tailor your resume to a job post. It doesn&apos;t promise interviews or shortlisting.</p>
      </LegalSection>
      <LegalSection title="Your part">
        <p>You are responsible for checking that every line in your resume is true before you apply.</p>
      </LegalSection>
      <LegalSection title="The free service">
        <p>The free service may change or stop.</p>
      </LegalSection>
      <LegalSection title="The sample">
        <p>The person in the sample resume is fictional.</p>
      </LegalSection>
    </LegalPage>
  );
}
