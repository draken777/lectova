import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";

export default async function ClassPage({ params }: PageProps<"/class/[classId]">) {
  const { classId } = await params;
  return (
    <PageShell title="Class" backHref="/library">
      <p className="text-xs text-gray-400">id: {classId}</p>
      <ComingSoon day="Day 3 (morning)" />
    </PageShell>
  );
}
