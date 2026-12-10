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
  // getClaims checks the login token locally (getUser asked Supabase over the network).
  const { data: auth } = await supabase.auth.getClaims();
  const user = auth?.claims?.sub ? { id: auth.claims.sub } : null;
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

  const markProcessing = supabase.from("notes").update({ status: "processing", error: null }).eq("id", noteId);

  const fail = async (message: string, status = 500) => {
    await supabase.from("notes").update({ status: "failed", error: message }).eq("id", noteId);
    return NextResponse.json({ error: message }, { status });
  };

  if (!isAIConfigured()) {
    await markProcessing;
    return fail(e.notConfigured, 503);
  }

  const photos = [...(note.note_photos ?? [])].sort((a, b) => a.position - b.position);
  if (photos.length === 0) return markProcessing.then(() => fail(e.noPhotos, 400));
  // the app allows 1–5; stops oversized AI calls
  if (photos.length > MAX_PHOTOS) return markProcessing.then(() => fail(e.generic, 400));

  // Download all photos at the same time, while the note is marked "processing"
  // (storage policies only allow the owner's own folder).
  const [, downloads] = await Promise.all([
    markProcessing,
    Promise.all(photos.map((p) => supabase.storage.from("board-photos").download(p.storage_path))),
  ]);
  if (downloads.some((d) => d.error || !d.data)) return fail(e.readPhotos);
  const images: BoardImage[] = await Promise.all(
    downloads.map(async (d) => ({
      data: Buffer.from(await d.data!.arrayBuffer()).toString("base64"),
      mediaType: "image/jpeg" as const,
    })),
  );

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
