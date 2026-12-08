import type { Metadata } from "next";
import LegalPage, { CONTACT_EMAIL } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy · Lectova" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        Lectova is a student project that turns photos of lecture whiteboards into notes. This page explains
        what we collect, why, and what you can do about it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your account: email address, and your name and profile picture if you sign in with Google.</li>
        <li>Your setup: semester start date, time zone, classes and weekly class times.</li>
        <li>Your content: the board photos you upload and the notes made from them.</li>
      </ul>
      <p>We do not collect your contacts, location or anything else from your phone.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To log you in and keep your notes private to your account.</li>
        <li>To file each photo under the right class and week.</li>
        <li>To turn your photos into notes with AI.</li>
      </ul>
      <p>We do not sell your data and we do not show ads.</p>

      <h2>Who processes it</h2>
      <ul>
        <li>
          <strong>Supabase</strong> stores your account, classes, photos and notes.
        </li>
        <li>
          <strong>Anthropic</strong> (Claude API) receives your board photos to write the notes. Under
          Anthropic&apos;s commercial terms, API data is not used to train their models.
        </li>
        <li>
          <strong>Google</strong> handles sign-in if you choose &quot;Continue with Google&quot;. We only get
          your email, name and profile picture.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website.
        </li>
      </ul>

      <h2>Sharing</h2>
      <p>
        Your notes are private. If you create a share link for a note, anyone with that link can view that one
        note.
      </p>

      <h2>Deleting your data</h2>
      <p>
        You can delete any note (and its photos) in the app. To delete your whole account and all its data,
        email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and we will do it within 30 days.
      </p>

      <h2>Contact</h2>
      <p>
        Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
