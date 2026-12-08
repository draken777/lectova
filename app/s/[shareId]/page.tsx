import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Logo from "@/components/Logo";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import NoteView from "@/components/NoteView";
import PhotoStrip from "@/components/PhotoStrip";
import Skeleton from "@/components/Skeleton";
import { primaryButton } from "@/components/ui";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

type SharedNote = {
  topic: string | null;
  content_md: string | null;
  week_number: number;
  class_name: string;
  class_emoji: string;
  class_color: string;
  photo_paths: string[];
};

/** One note by its share id (security-definer function: works logged out, only for that note). */
async function loadShared(shareId: string): Promise<SharedNote | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_shared_note", { p_share_id: shareId });
  return ((data as SharedNote[] | null) ?? [])[0] ?? null;
}

/** First real sentence of the note, for link previews. */
function previewText(md: string | null) {
  const line = (md ?? "")
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("#") && !l.startsWith("$$"));
  return (line ?? "").replace(/[*_`$\\]/g, "").slice(0, 180);
}

export async function generateMetadata({ params }: PageProps<"/s/[shareId]">): Promise<Metadata> {
  const { shareId } = await params;
  const note = await loadShared(shareId);
  if (!note) return { title: "Lectova" };
  const title = `${note.topic ?? note.class_name} · Lectova`;
  const description = previewText(note.content_md) || "Notes made with Lectova";
  return { title, description, openGraph: { title, description, type: "article", images: ["/opengraph-image"] }, twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] } };
}

export default function SharedNotePage({ params }: PageProps<"/s/[shareId]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-4 pb-12">
      <Suspense fallback={<Skeleton rows={4} />}>
        <SharedNoteContent params={params} />
      </Suspense>
    </main>
  );
}

async function SharedNoteContent({ params }: { params: PageProps<"/s/[shareId]">["params"] }) {
  const { shareId } = await params;
  const [note, tAll] = await Promise.all([loadShared(shareId), getT()]);
  const t = tAll.share;

  const header = (
    <div className="flex items-center justify-between print:hidden">
      <Link href="/">
        <Logo />
      </Link>
      <LocaleSwitcher compact />
    </div>
  );

  if (!note || !note.content_md) {
    return (
      <>
        {header}
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/15 bg-white/60 px-6 py-10 text-center">
          <span className="text-4xl">🔗</span>
          <p className="text-lg font-semibold">{t.notFound}</p>
          <p className="text-sm text-muted">{t.notFoundText}</p>
          <Link href="/" className={`${primaryButton} mt-2`}>
            {t.ctaButton}
          </Link>
        </div>
      </>
    );
  }

  // Photos are private in storage; short-lived signed URLs need the service key (optional).
  let urls: string[] = [];
  if (note.photo_paths.length && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { data } = await createAdminClient().storage.from("board-photos").createSignedUrls(note.photo_paths, 60 * 60);
    urls = (data ?? []).flatMap((s) => (s.signedUrl ? [s.signedUrl] : []));
  }

  return (
    <>
      {header}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white" style={{ backgroundColor: note.class_color }}>
            <span aria-hidden>{note.class_emoji}</span>
            {note.class_name}
          </span>
          <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-muted">{tAll.common.week(note.week_number)}</span>
        </div>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink">{note.topic ?? tAll.note.untitled}</h1>
        <p className="text-xs text-muted">{t.sharedBy}</p>
      </header>
      <PhotoStrip urls={urls} altFor={tAll.note.photo} />
      <NoteView markdown={note.content_md} hideTitle />
      <section className="mt-2 flex flex-col items-center gap-3 rounded-2xl bg-board px-6 py-8 text-center text-white shadow-card ring-4 ring-[#c9a46a] print:hidden">
        <p className="text-lg font-bold">{t.ctaTitle}</p>
        <p className="text-sm text-white/75">{t.ctaText}</p>
        <Link href="/signup" className="mt-1 inline-flex h-12 items-center rounded-xl bg-white px-6 font-semibold text-board active:scale-[0.98]">
          {t.ctaButton}
        </Link>
      </section>
    </>
  );
}
