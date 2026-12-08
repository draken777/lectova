// POST { noteId } → reads the note's photos, asks Claude for notes, saves them.
// Also used for "Try again" / regenerate: it resets the note to processing first.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toNoteLanguage } from "@/lib/language";
import { MAX_PHOTOS } from "@/lib/image";
import { getT } from "@/lib/i18n/server";
import { boardToNotes, FriendlyAIError, isAIConfigured, type BoardImage } from "@/lib/ai/boardToNotes";

export const maxDuration = 60;

/** Free AI notes per user per 24 hours (new notes + regenerations). Change with DAILY_NOTE_LIMIT. */
const DAILY_LIMIT = Number(process.env.DAILY_NOTE_LIMIT) || 10;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { noteId?: unknown } | null;
  const noteId = typeof body?.noteId === "string" ? body.noteId : null;
  if (!noteId) return NextResponse.json({ error: "noteId is required" }, { status: 400 });

  const e = (await getT()).errors;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: e.loginAgain }, { status: 401 });

  // Row-level security means this only finds the note if this user owns it.
  const { data: note } = await supabase
    .from("notes")
    .select("*, classes(name), note_photos(storage_path, position)")
    .eq("id", noteId)
    .maybeSingle();
  if (!note) return NextResponse.json({ error: e.notFound }, { status: 404 });

  // Cost control: record this run first, then count runs in the last 24 hours (this one included).
  // Recording first means many requests fired at once can't all slip past the check.
  // Checked before touching the note, so a finished note stays readable when the limit is hit.
  // If the table is missing, don't block anyone (logged so it shows up in Vercel).
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { error: insertError } = await supabase.from("ai_usage").insert({ user_id: user.id });
  const { count, error: usageError } = insertError
    ? { count: null, error: insertError }
    : await supabase.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", since);
  if (usageError) console.warn("[notes/generate] usage check skipped:", usageError.message);
  else if ((count ?? 0) > DAILY_LIMIT) {
    const message = e.limit(DAILY_LIMIT);
    if (!note.content_md) await supabase.from("notes").update({ status: "failed", error: message }).eq("id", noteId);
    return NextResponse.json({ error: message, limit: true }, { status: 429 });
  }

  await supabase.from("notes").update({ status: "processing", error: null }).eq("id", noteId);

  const fail = async (message: string, status = 500) => {
    await supabase.from("notes").update({ status: "failed", error: message }).eq("id", noteId);
    return NextResponse.json({ error: message }, { status });
  };

  if (!isAIConfigured()) {
    return fail(e.notConfigured, 503);
  }

  const photos = [...(note.note_photos ?? [])].sort((a, b) => a.position - b.position);
  if (photos.length === 0) return fail(e.noPhotos, 400);
  if (photos.length > MAX_PHOTOS) return fail(e.generic, 400); // the app allows 1–5; stops oversized AI calls

  // Download photos (storage policies only allow the owner's own folder).
  const images: BoardImage[] = [];
  for (const p of photos) {
    const { data: file, error } = await supabase.storage.from("board-photos").download(p.storage_path);
    if (error || !file) return fail(e.readPhotos);
    images.push({
      data: Buffer.from(await file.arrayBuffer()).toString("base64"),
      mediaType: "image/jpeg",
    });
  }

  const classInfo = note.classes as unknown as { name: string } | { name: string }[] | null;
  const className = (Array.isArray(classInfo) ? classInfo[0]?.name : classInfo?.name) ?? "Unknown class";

  try {
    const { markdown, title } = await boardToNotes({
      images,
      className,
      weekNumber: note.week_number,
      topic: note.topic,
      language: toNoteLanguage(note.language),
    });
    const { error } = await supabase
      .from("notes")
      .update({
        content_md: markdown,
        topic: note.topic || title,
        status: "ready",
        error: null,
      })
      .eq("id", noteId);
    if (error) return fail(e.notSaved);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[notes/generate]", error);
    const message =
      error instanceof FriendlyAIError
        ? error.code === "apiError"
          ? e.apiError(error.status)
          : e[error.code]
        : e.generic;
    return fail(message);
  }
}
