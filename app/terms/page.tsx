import type { Metadata } from "next";
import LegalPage, { CONTACT_EMAIL } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of Service · Lectova" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>By using Lectova you agree to these terms. They are short on purpose.</p>

      <h2>The service</h2>
      <p>
        Lectova turns photos of lecture boards into notes and organizes them by class and week. It is a free
        student project and may change, pause or stop at any time.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your login safe. You are responsible for what happens in your account.</li>
        <li>One person per account.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>You own the photos you upload and the notes made from them.</li>
        <li>You give us permission to store and process them only to run the service for you.</li>
        <li>Only upload photos you are allowed to take and share. Respect your university&apos;s rules.</li>
        <li>Don&apos;t upload anything illegal, or photos of people who haven&apos;t agreed to it.</li>
      </ul>

      <h2>AI notes can be wrong</h2>
      <p>
        Notes are written by AI and can contain mistakes, especially with messy handwriting. Always check them
        against your lecture and course materials. Lectova is a study aid, not a replacement for attending
        class.
      </p>

      <h2>No warranty</h2>
      <p>
        Lectova is provided &quot;as is&quot;, without warranties. We are not liable for lost notes, wrong
        notes or exam results. Keep your own copy of anything important.
      </p>

      <h2>Ending</h2>
      <p>
        You can stop using Lectova at any time and ask us to delete your data. We may close accounts that
        misuse the service.
      </p>

      <h2>Contact</h2>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
