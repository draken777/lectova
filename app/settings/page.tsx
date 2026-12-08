import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";
import LogoutButton from "@/components/LogoutButton";

export default function SettingsPage() {
  return (
    <PageShell title="Settings" backHref="/library">
      <ComingSoon day="Day 1 (evening)" />
      <LogoutButton />
    </PageShell>
  );
}
