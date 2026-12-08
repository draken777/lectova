import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { TERMS } from "@/lib/i18n/legal";

export const metadata: Metadata = { title: "Terms of Service · Lectova" };

export default function TermsPage() {
  return <LegalPage docs={TERMS} />;
}
