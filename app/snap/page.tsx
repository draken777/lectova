import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";

export default function SnapPage() {
  return (
    <PageShell title="Snap the board" backHref="/library">
      <ComingSoon day="Day 2 (morning)" />
    </PageShell>
  );
}
