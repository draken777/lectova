// POST { classId, weeks: number[] } → an exam pack made from those weeks' finished notes.
// Not saved in the database: the exam page keeps the last pack in the browser.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toNoteLanguage } from "@/lib/language";
import { getT } from "@/lib/i18n/server";
import { FriendlyAIError } from "@/lib/ai/boardToNotes";
import { notesToExam } from "@/lib/ai/notesToExam";
import { packNotes, type ExamNote } from "@/lib/exam";

export const maxDuration = 60;

/** Shares the daily AI budget with notes (DAILY_NOTE_LIMIT), so exam mode can't run up the bill. */
const DAILY_LIMIT = Number(process.env.DAILY_NOTE_LIMIT) || 10;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { classId?: unknown; weeks?: unknown } | null;
  const classId = typeof body?.classId === "string" ? body.classId : null;
  const weeks = Array.isArray(body?.weeks)
    ? body.weeks.filter((w): w is number => Number.isInteger(w) && w > 0 && w < 100)
    : [];
  if (!classId || weeks.length === 0) return NextResponse.json({ error: "classId and weeks are required" }, { status: 400 });

  const t = await getT();
  const e = t.errors;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return NextResponse.json({ error: e.loginAgain }, { status: 401 });

  // Row-level security: only the student's own class and notes come back.
  const [classRes, notesRes, profileRes] = await Promise.all([
    supabase.from("classes").select("name").eq("id", classId).maybeSingle(),
    supabase
      .from("notes")
      .select("week_number, topic, content_md")
      .eq("class_id", classId)
      .eq("user_id", userId)
      .eq("status", "ready")
      .in("week_number", weeks)
      .order("week_number")
      .order("taken_at"),
    supabase.from("profiles").select("note_language").maybeSingle(),
  ]);
  if (!classRes.data) return NextResponse.json({ error: t.exam.classMissing }, { status: 404 });
  const notes = ((notesRes.data ?? []) as ExamNote[]).filter((n) => n.content_md?.trim());
  if (notes.length === 0) return NextResponse.json({ error: t.exam.noNotes }, { status: 400 });

  // Same cost control as /api/notes/generate: record first, then count the last 24 hours.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { error: insertError } = await supabase.from("ai_usage").insert({ user_id: userId });
  const { count, error: usageError } = insertError
    ? { count: null, error: insertError }
    : await supabase.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", since);
  if (usageError) console.warn("[exam] usage check skipped:", usageError.message);
  else if ((count ?? 0) > DAILY_LIMIT) {
    return NextResponse.json({ error: t.exam.limit(DAILY_LIMIT), limit: true }, { status: 429 });
  }

  const { text, trimmed } = packNotes(notes);
  try {
    const pack = await notesToExam({
      notesText: text,
      className: classRes.data.name,
      language: toNoteLanguage(profileRes.data?.note_language),
    });
    return NextResponse.json({ pack, trimmed, noteCount: notes.length });
  } catch (error) {
    console.error("[exam]", error);
    const message =
      error instanceof FriendlyAIError
        ? error.code === "apiError"
          ? e.apiError(error.status)
          : error.code === "refused" || error.code === "empty"
            ? t.exam.aiFailed
            : error.code === "timeout"
              ? t.exam.timeout
              : e[error.code]
        : t.exam.aiFailed;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
