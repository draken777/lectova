import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { PRIVACY } from "@/lib/i18n/legal";

export const metadata: Metadata = { title: "Privacy Policy · Lectova" };

export default function PrivacyPage() {
  return <LegalPage docs={PRIVACY} />;
}
