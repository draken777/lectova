import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";

export default async function NotePage({ params }: PageProps<"/note/[noteId]">) {
  const { noteId } = await params;
  return (
    <PageShell title="Note" backHref="/library">
      <p className="text-xs text-gray-400">id: {noteId}</p>
      <ComingSoon day="Day 2 (afternoon)" />
    </PageShell>
  );
}
