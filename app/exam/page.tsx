import { Suspense } from "react";
import { TopBar } from "@/components/PageShell";
import Skeleton from "@/components/Skeleton";
import ExamMode, { type ExamClass } from "@/components/ExamMode";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { getDict } from "@/lib/i18n";

// Exam mode: pick a class and weeks → summary by week, formula sheet, 10 practice questions.
export default async function ExamPage({ searchParams }: PageProps<"/exam">) {
  const t = getDict(await getLocale());
  const raw = (await searchParams).class;
  const classId = typeof raw === "string" ? raw : null;
  return (
    <>
      <TopBar backHref="/library" backLabel={t.auth.home} nav />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-2 pb-16 lg:max-w-3xl lg:pt-8">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{t.exam.title}</h1>
        <Suspense fallback={<Skeleton rows={3} />}>
          <ExamContent classId={classId} />
        </Suspense>
      </main>
    </>
  );
}

async function ExamContent({ classId }: { classId: string | null }) {
  const supabase = await createClient();
  const [classesRes, notesRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    // Only which weeks have finished notes; the note text is read by the API when the pack is made.
    supabase.from("notes").select("class_id, week_number").eq("status", "ready"),
  ]);
  const weeksByClass = new Map<string, Set<number>>();
  for (const n of (notesRes.data ?? []) as { class_id: string; week_number: number }[]) {
    weeksByClass.set(n.class_id, (weeksByClass.get(n.class_id) ?? new Set()).add(n.week_number));
  }
  const classes: ExamClass[] = ((classesRes.data ?? []) as Omit<ExamClass, "weeks">[]).map((c) => ({
    ...c,
    weeks: [...(weeksByClass.get(c.id) ?? [])].sort((a, b) => a - b),
  }));
  // Start on the class from the link, else the first class that has notes.
  const initial = classes.find((c) => c.id === classId) ?? classes.find((c) => c.weeks.length > 0) ?? classes[0];
  return <ExamMode classes={classes} initialClassId={initial?.id ?? null} loadError={Boolean(classesRes.error)} />;
}
