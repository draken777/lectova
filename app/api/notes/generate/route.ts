// POST { noteId } → reads the note's photos, asks Claude for notes, saves them.
// Also used for "Try again" / regenerate: it resets the note to processing first.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toNoteLanguage } from "@/lib/language";
import { boardToNotes, FriendlyAIError, isAIConfigured, type BoardImage } from "@/lib/ai/boardToNotes";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { noteId?: unknown } | null;
  const noteId = typeof body?.noteId === "string" ? body.noteId : null;
  if (!noteId) return NextResponse.json({ error: "noteId is required" }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  // Row-level security means this only finds the note if this user owns it.
  const { data: note } = await supabase
    .from("notes")
    .select("*, classes(name), note_photos(storage_path, position)")
    .eq("id", noteId)
    .maybeSingle();
  if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });

  await supabase.from("notes").update({ status: "processing", error: null }).eq("id", noteId);

  const fail = async (message: string, status = 500) => {
    await supabase.from("notes").update({ status: "failed", error: message }).eq("id", noteId);
    return NextResponse.json({ error: message }, { status });
  };

  if (!isAIConfigured()) {
    return fail(
      "AI isn't set up yet: add ANTHROPIC_API_KEY to .env.local (or Vercel) and restart the app.",
      503,
    );
  }

  const photos = [...(note.note_photos ?? [])].sort((a, b) => a.position - b.position);
  if (photos.length === 0) return fail("This note has no photos. Delete it and snap again.", 400);

  // Download photos (storage policies only allow the owner's own folder).
  const images: BoardImage[] = [];
  for (const p of photos) {
    const { data: file, error } = await supabase.storage.from("board-photos").download(p.storage_path);
    if (error || !file) return fail("Couldn't read the uploaded photos. Try again.");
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
    if (error) return fail("Notes were made but couldn't be saved. Try again.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[notes/generate]", error);
    const message =
      error instanceof FriendlyAIError ? error.message : "Something went wrong making your notes. Try again.";
    return fail(message);
  }
}
