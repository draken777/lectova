import { Suspense } from "react";
import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";
import Skeleton from "@/components/Skeleton";

export default function NotePage({ params }: PageProps<"/note/[noteId]">) {
  return (
    <PageShell title="Note" backHref="/library">
      <Suspense fallback={<Skeleton rows={3} />}>
        <NoteContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function NoteContent({ params }: { params: PageProps<"/note/[noteId]">["params"] }) {
  const { noteId } = await params;
  return (
    <>
      <p className="text-xs text-gray-400">id: {noteId}</p>
      <ComingSoon day="Day 2 (afternoon)" />
    </>
  );
}
