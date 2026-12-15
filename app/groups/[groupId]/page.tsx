import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import SnapButton from "@/components/SnapButton";
import GroupCode from "@/components/GroupCode";
import LeaveGroupButton from "@/components/LeaveGroupButton";
import { TopBar } from "@/components/PageShell";
import { card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";
import { previewText } from "@/lib/preview";
import type { GroupRow } from "@/lib/types";

type GroupNote = {
  id: string;
  topic: string | null;
  status: "processing" | "ready" | "failed";
  week_number: number;
  taken_at: string;
  preview: string | null;
  author_name: string | null;
  is_mine: boolean;
  class_name: string;
  class_emoji: string;
  class_color: string;
};

type Member = { user_id: string; full_name: string | null; is_owner: boolean; is_me: boolean };

// One group: join code, members, and every note posted to it (newest first).
export default async function GroupPage({ params }: PageProps<"/groups/[groupId]">) {
  const t = getDict(await getLocale());
  return (
    <>
      <TopBar backHref="/groups" backLabel={t.groups.back} nav />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-2 pb-32 lg:max-w-3xl lg:px-8 lg:pt-8">
        <Suspense fallback={<Skeleton rows={4} />}>
          <GroupContent params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function GroupContent({ params }: { params: PageProps<"/groups/[groupId]">["params"] }) {
  const { groupId } = await params;
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const [groupRes, notesRes, membersRes] = await Promise.all([
    supabase.from("groups").select("id, name, code").eq("id", groupId).maybeSingle(),
    supabase.rpc("get_group_notes", { p_group_id: groupId }),
    supabase.rpc("get_group_members", { p_group_id: groupId }),
  ]);
  if (groupRes.error) return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{t.groups.loadError}</p>;
  if (!groupRes.data) notFound(); // not a member (or the group is gone)
  const group = groupRes.data as GroupRow;
  const notes = (notesRes.data ?? []) as GroupNote[];
  const members = (membersRes.data ?? []) as Member[];
  const nameOf = (m: { is_me: boolean; full_name: string | null }) => (m.is_me ? t.groups.you : m.full_name || t.groups.classmate);

  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-3xl shadow-card" aria-hidden>
          👥
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[1.75rem] leading-tight font-bold tracking-tight lg:text-[2.25rem]">{group.name}</h1>
          <p className="text-sm text-muted">
            {t.groups.members(members.length || 1)} · {t.common.notesCount(notes.length)}
          </p>
        </div>
      </div>

      <GroupCode name={group.name} code={group.code} />

      {members.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {members.map((m) => (
            <li key={m.user_id} className="rounded-full bg-ink/[0.05] px-3 py-1 text-[13px] font-medium text-ink/80">
              {nameOf(m)}
              {m.is_owner && <span className="text-muted"> · {t.groups.owner}</span>}
            </li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="px-0.5 text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.groups.notes}</h2>
        {notesRes.error ? (
          <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{t.groups.loadError}</p>
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink/15 bg-surface/60 px-6 py-10 text-center">
            <span className="text-5xl">📸</span>
            <p className="max-w-[18rem] text-sm text-muted">{t.groups.noNotes}</p>
          </div>
        ) : (
          <ul className={`${card} flex flex-col overflow-hidden`}>
            {notes.map((n, i) => {
              const preview = n.status === "ready" ? previewText(n.preview, 120) : "";
              const author = nameOf({ is_me: n.is_mine, full_name: n.author_name });
              return (
                <li key={n.id} className={i > 0 ? "border-t border-ink/5" : ""}>
                  <Link href={`/note/${n.id}`} className="flex items-center gap-3 px-3 py-3 active:bg-ink/[0.03] lg:hover:bg-ink/[0.02]">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl"
                      style={{ background: `linear-gradient(145deg, ${n.class_color}, color-mix(in oklab, ${n.class_color} 70%, black))` }}
                      aria-hidden
                    >
                      {n.class_emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {n.topic || (n.status === "processing" ? t.classPage.reading : t.classPage.untitled)}
                      </span>
                      {preview && <span className="block truncate text-[13px] text-ink/60">{preview}</span>}
                      <span className="block truncate text-xs text-muted">
                        {[
                          author,
                          n.class_name,
                          t.common.week(n.week_number),
                          new Date(n.taken_at).toLocaleDateString(intlLocale(locale), { day: "numeric", month: "short" }),
                        ].join(" · ")}
                      </span>
                    </span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink/25">
                      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex justify-center">
        <LeaveGroupButton groupId={group.id} />
      </div>
      <SnapButton groupId={group.id} label={t.groups.snapForGroup} />
    </>
  );
}
