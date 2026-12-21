// Exam mode helpers shared by the API route and the exam page (no server-only code here).

export type ExamNote = { week_number: number; topic: string | null; content_md: string };
export type ExamQuestion = { question: string; answer: string };
/** What the AI returns: a summary by week, a formula sheet (may be empty) and practice questions. */
export type ExamPack = { summary: string; formulas: string; questions: ExamQuestion[] };

/** Keep the AI call fast (it must finish within ~55s): long notes are cut, very many notes are capped. */
export const MAX_NOTE_CHARS = 12_000;
export const MAX_TOTAL_CHARS = 150_000;

/** Notes in week order, as one text for the AI. `trimmed` tells the page to say some notes were shortened. */
export function packNotes(notes: ExamNote[]): { text: string; trimmed: boolean } {
  const sorted = [...notes].sort((a, b) => a.week_number - b.week_number);
  let trimmed = false;
  let total = 0;
  const parts: string[] = [];
  for (const n of sorted) {
    let body = n.content_md.trim();
    if (body.length > MAX_NOTE_CHARS) {
      body = `${body.slice(0, MAX_NOTE_CHARS)}\n[…note shortened…]`;
      trimmed = true;
    }
    const part = `=== Week ${n.week_number}${n.topic ? ` · ${n.topic}` : ""} ===\n${body}`;
    if (total + part.length > MAX_TOTAL_CHARS) {
      trimmed = true;
      break;
    }
    parts.push(part);
    total += part.length;
  }
  return { text: parts.join("\n\n"), trimmed };
}

/** Checks the AI's JSON has the shape we render; null if not. */
export function parseExamPack(raw: unknown): ExamPack | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.summary !== "string" || !Array.isArray(r.questions)) return null;
  const questions = r.questions.flatMap((q): ExamQuestion[] => {
    if (!q || typeof q !== "object") return [];
    const { question, answer } = q as Record<string, unknown>;
    return typeof question === "string" && typeof answer === "string" && question.trim()
      ? [{ question: question.trim(), answer: answer.trim() }]
      : [];
  });
  if (!r.summary.trim() || questions.length === 0) return null;
  return { summary: r.summary.trim(), formulas: typeof r.formulas === "string" ? r.formulas.trim() : "", questions };
}

/** Browser cache key for one class + set of weeks, so reopening Exam mode shows the last pack for free. */
export function examCacheKey(classId: string, weeks: number[]) {
  return `lectova-exam:${classId}:${[...weeks].sort((a, b) => a - b).join(",")}`;
}
