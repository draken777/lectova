// Server only: sends board photos to Claude and gets back markdown notes.
// Prompt from mds/TECH_SPEC.md §7.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { NoteLanguage } from "@/lib/language";

export type BoardImage = { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export type BoardToNotesInput = {
  images: BoardImage[];
  className: string;
  weekNumber: number;
  topic: string | null;
  language: NoteLanguage;
};

export type BoardToNotesResult = { markdown: string; title: string | null };

/** Thrown with a code the API route turns into a translated, student-friendly message. */
export type AIErrorCode =
  | "notConfigured" | "badKey" | "busy" | "timeout" | "noCredit" | "apiError" | "unreachable" | "refused" | "empty";
export class FriendlyAIError extends Error {
  constructor(public code: AIErrorCode, public status = "?") {
    super(code);
  }
}

export function isAIConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const HEADINGS: Record<NoteLanguage, { summary: string; notes: string; terms: string; questions: string }> = {
  en: { summary: "Summary", notes: "Notes", terms: "Key terms", questions: "Possible exam questions" },
  az: { summary: "Xülasə", notes: "Qeydlər", terms: "Əsas terminlər", questions: "Mümkün imtahan sualları" },
  ru: { summary: "Кратко", notes: "Конспект", terms: "Ключевые термины", questions: "Возможные вопросы на экзамене" },
};

const LANGUAGE_RULE: Record<NoteLanguage, string> = {
  en: "- Write the whole note in English. If the board is in another language, translate it.",
  az: `- Write the whole note in Azerbaijani (Azərbaycan dili, Latin alphabet with ə, ğ, ı, ö, ü, ç, ş).
  If the board is in another language, translate it. Use the standard Azerbaijani academic terms;
  if a technical term has no common Azerbaijani form, keep the original in parentheses once, e.g. "yığın (stack)".
  Do not translate code, variable names, or anything inside LaTeX formulas.`,
  ru: `- Write the whole note in Russian. If the board is in another language, translate it.
  Use standard Russian academic terminology; if a technical term is usually left in English, keep it,
  e.g. "стек (stack)". Do not translate code, variable names, or anything inside LaTeX formulas.
  Inside LaTeX, write Russian words with \\text{...}.`,
};

function systemPrompt({ className, weekNumber, topic, language }: Omit<BoardToNotesInput, "images">) {
  const h = HEADINGS[language];
  return `You turn photos of a university lecture whiteboard into clear, complete study notes.

Course: ${className}. Week ${weekNumber}. Topic (may be empty): ${topic ?? ""}.

Rules:
- Read everything on the board: text, handwriting, formulas, code, diagrams.
- Combine all photos into ONE note, in logical order. Remove duplicates between photos.
- Expand short board points into full, simple explanations a student can revise from,
  but never invent facts that contradict the board. If something is unreadable, write [unclear].
- Formulas: LaTeX. Use inline $...$ only for short symbols or a formula inside a sentence.
  Put every standalone equation and every step of a derivation in its own display block,
  with $$ on its own line before and after. Never put two formulas next to each other on one line.
- In LaTeX use commands, not Unicode symbols: \\Delta, \\omega, \\lambda, \\beta, \\int, \\Rightarrow, \\cdot, -.
  Write multi-letter subscripts as text: v_{\\text{cm}}. Evaluation limits: \\Big|_{0}^{L}.
- Code: fenced code blocks with the language (e.g. \`\`\`c).
- Diagrams: describe them briefly in words, or as a small table if suitable.
${LANGUAGE_RULE[language]}

Output format (markdown only, no preamble):
# <short topic title>
## ${h.summary}
<3–5 sentences>
## ${h.notes}
<structured sections with headings, bullet points, formulas, code>
## ${h.terms}
<term — one-line definition>
## ${h.questions}
<3–5 questions>`;
}

/** First "# " heading → suggested topic title. */
export function parseTitle(markdown: string): string | null {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim().slice(0, 120) : null;
}

export async function boardToNotes(input: BoardToNotesInput): Promise<BoardToNotesResult> {
  if (!isAIConfigured()) {
    throw new FriendlyAIError("notConfigured");
  }
  const client = new Anthropic({ timeout: 55_000, maxRetries: 1 });
  // Always Haiku 5.5: cheap and fast, and reads board photos well.
  // Fixed in code on purpose, so an old ANTHROPIC_MODEL setting on Vercel can't switch it back to Sonnet.
  const model = "claude-haiku-5-5";
  console.log(`[notes] asking ${model} to read ${input.images.length} photo(s)`);

  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    ...input.images.map(
      (img): Anthropic.Beta.BetaImageBlockParam => ({
        type: "image",
        source: { type: "base64", media_type: img.mediaType, data: img.data },
      }),
    ),
    {
      type: "text",
      text: `Here ${input.images.length === 1 ? "is 1 photo" : `are ${input.images.length} photos`} of the board. Write the notes.`,
    },
  ];

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      system: systemPrompt(input),
      output_config: { effort: "medium" }, // good notes, fast enough for a 60s request
      // No `fallbacks` here: Haiku 5.5 has no server-side fallback, so a refusal is handled below.
      messages: [{ role: "user", content }],
    });
  } catch (error) {
    throw toFriendlyError(error);
  }

  if (response.stop_reason === "refusal") {
    throw new FriendlyAIError("refused");
  }

  const markdown = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (!markdown) throw new FriendlyAIError("empty");

  return { markdown, title: parseTitle(markdown) };
}

/** Turns an Anthropic SDK error into a FriendlyAIError the routes can translate. Shared with exam mode. */
export function toFriendlyError(error: unknown): FriendlyAIError {
  if (error instanceof Anthropic.AuthenticationError) return new FriendlyAIError("badKey");
  if (error instanceof Anthropic.RateLimitError) return new FriendlyAIError("busy");
  if (error instanceof Anthropic.APIConnectionTimeoutError) return new FriendlyAIError("timeout");
  if (error instanceof Anthropic.APIError) {
    const msg = String(error.message).toLowerCase();
    if (error.status === 400 && msg.includes("credit")) return new FriendlyAIError("noCredit");
    return new FriendlyAIError("apiError", String(error.status ?? "?"));
  }
  return new FriendlyAIError("unreachable");
}
