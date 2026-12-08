import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Logo, { LogoMark } from "@/components/Logo";
import PrintButton from "@/components/PrintButton";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import NoteView from "@/components/NoteView";
import PhotoStrip from "@/components/PhotoStrip";
import Skeleton from "@/components/Skeleton";
import { primaryButton, secondaryButton } from "@/components/ui";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { previewText } from "@/lib/preview";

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
      {/* Slim "Made with Lectova" bar: what this is, one tap to try it. */}
      <div className="-mx-4 -mt-4 flex items-center gap-3 bg-board px-4 py-2.5 text-white sm:rounded-b-2xl print:hidden">
        <Link href="/" aria-label="Lectova" className="shrink-0">
          <LogoMark size={28} />
        </Link>
        <p className="min-w-0 flex-1 text-[13px] leading-snug">
          <span className="block font-bold">{t.bannerTitle}</span>
          <span className="block truncate text-white/75">{t.bannerText}</span>
        </p>
        <Link href="/signup" className="shrink-0 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-board active:scale-95">
          {t.bannerButton}
        </Link>
      </div>
      <header className="flex flex-col gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white" style={{ backgroundColor: note.class_color }}>
            <span aria-hidden>{note.class_emoji}</span>
            {note.class_name}
          </span>
          <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-muted">{tAll.common.week(note.week_number)}</span>
          <span className="ml-auto print:hidden">
            <LocaleSwitcher compact />
          </span>
        </div>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink">{note.topic ?? tAll.note.untitled}</h1>
        <p className="text-xs text-muted">{t.sharedBy}</p>
      </header>
      <PhotoStrip urls={urls} />
      <NoteView markdown={note.content_md} hideTitle />
      <div className="h-16 print:hidden" aria-hidden />
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/90 backdrop-blur-md print:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex w-full max-w-2xl gap-2 px-4 pt-3">
          <PrintButton label={t.savePdf} fileName={`${note.topic ?? note.class_name} - Lectova`} className={`${secondaryButton} w-24 shrink-0 px-2 whitespace-nowrap`} />
          <Link href="/signup" className={`${primaryButton} min-w-0 flex-1 px-3 text-center leading-tight`}>
            {t.getOwn}
          </Link>
        </div>
      </div>
    </>
  );
}
