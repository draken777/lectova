// Server only: turns a class's notes into an exam pack (summary by week, formula sheet, practice questions).
// Spec: mds/TECH_SPEC.md §8.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { NoteLanguage } from "@/lib/language";
import { FriendlyAIError, isAIConfigured, toFriendlyError } from "@/lib/ai/boardToNotes";
import { parseExamPack, type ExamPack } from "@/lib/exam";

const LANGUAGE_NAME: Record<NoteLanguage, string> = {
  en: "English",
  az: "Azerbaijani (Azərbaycan dili, Latin alphabet)",
  ru: "Russian",
};

// The reply must match this JSON shape (structured outputs), so the page never has to guess.
const SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    formulas: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: { question: { type: "string" }, answer: { type: "string" } },
        required: ["question", "answer"],
        additionalProperties: false,
      },
    },
  },
  required: ["summary", "formulas", "questions"],
  additionalProperties: false,
};

function systemPrompt(className: string, language: NoteLanguage) {
  return `You help a university student revise for an exam in "${className}".
You get the student's lecture notes, one block per week. Build a revision pack from them.

Return JSON with:
- "summary": markdown. One "### Week N · <topic>" section per week, in week order, with the
  3–6 most important points as bullets. Short and exam-focused.
- "formulas": markdown formula sheet: every important formula from the notes, grouped under short
  "### " headings, each with a one-line meaning of its symbols. Empty string if the notes have no formulas.
- "questions": exactly 10 practice questions that cover all the weeks, from easy to hard: a mix of
  definitions, explanations, calculations (if the subject has them) and code reading (if it has code).
  Each "answer" is a complete model answer in markdown, with the working shown for calculations.

Rules:
- Use only what is in the notes. Never invent facts that contradict them.
- Formulas: LaTeX, inline $...$ for short symbols, display blocks with $$ on their own lines for equations.
  Use LaTeX commands, not Unicode symbols (\\Delta, \\omega, \\int, \\cdot).
- Code: fenced code blocks with the language.
- Write everything in ${LANGUAGE_NAME[language]}, even if some notes are in another language.
  Keep code, variable names and LaTeX untranslated.`;
}

export async function notesToExam(input: {
  notesText: string;
  className: string;
  language: NoteLanguage;
}): Promise<ExamPack> {
  if (!isAIConfigured()) throw new FriendlyAIError("notConfigured");
  const client = new Anthropic({ timeout: 55_000, maxRetries: 1 });
  // Same model as the notes: Haiku 5.5 is cheap and fast enough for a 60s request.
  const model = "claude-haiku-5-5";
  console.log(`[exam] asking ${model} for an exam pack (${input.notesText.length} chars of notes)`);

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      system: systemPrompt(input.className, input.language),
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } }, // low effort keeps it well under 60s
      messages: [{ role: "user", content: `My notes:\n\n${input.notesText}` }],
    });
  } catch (error) {
    throw toFriendlyError(error);
  }

  if (response.stop_reason === "refusal") throw new FriendlyAIError("refused");
  if (response.stop_reason === "max_tokens") throw new FriendlyAIError("empty");

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    // handled below
  }
  const pack = parseExamPack(raw);
  if (!pack) throw new FriendlyAIError("empty");
  return pack;
}
