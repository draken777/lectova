import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";
import LogoutButton from "@/components/LogoutButton";

export default function LibraryPage() {
  return (
    <PageShell title="Your classes">
      <ComingSoon day="Day 3 (morning)" />
      <LogoutButton />
    </PageShell>
  );
}
