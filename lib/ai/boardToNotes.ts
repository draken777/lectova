// Server only: sends board photos to Claude and gets back markdown notes.
// Prompt from mds/TECH_SPEC.md §7.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export type BoardImage = { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export type BoardToNotesInput = {
  images: BoardImage[];
  className: string;
  weekNumber: number;
  topic: string | null;
};

export type BoardToNotesResult = { markdown: string; title: string | null };

/** Thrown with a message that is safe to show to the student. */
export class FriendlyAIError extends Error {}

export function isAIConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function systemPrompt({ className, weekNumber, topic }: Omit<BoardToNotesInput, "images">) {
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
- Write in the same language as the board.

Output format (markdown only, no preamble):
# <short topic title>
## Summary
<3–5 sentences>
## Notes
<structured sections with headings, bullet points, formulas, code>
## Key terms
<term — one-line definition>
## Possible exam questions
<3–5 questions>`;
}

/** First "# " heading → suggested topic title. */
export function parseTitle(markdown: string): string | null {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim().slice(0, 120) : null;
}

export async function boardToNotes(input: BoardToNotesInput): Promise<BoardToNotesResult> {
  if (!isAIConfigured()) {
    throw new FriendlyAIError(
      "AI isn't set up yet: add ANTHROPIC_API_KEY to .env.local (or Vercel) and restart the app.",
    );
  }
  const client = new Anthropic({ timeout: 55_000, maxRetries: 1 });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5"; // read on every request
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
      // If the model declines for safety reasons, the API retries on a suitable fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      throw new FriendlyAIError("The Anthropic API key is wrong. Check ANTHROPIC_API_KEY.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new FriendlyAIError("The AI is busy right now. Wait a minute and try again.");
    }
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      throw new FriendlyAIError("The AI took too long. Try again, maybe with fewer photos.");
    }
    if (error instanceof Anthropic.APIError) {
      const msg = String(error.message).toLowerCase();
      if (error.status === 400 && msg.includes("credit")) {
        throw new FriendlyAIError("The Anthropic account is out of credit. Add credit in the Anthropic Console.");
      }
      throw new FriendlyAIError(`The AI failed (error ${error.status ?? "?"}). Try again.`);
    }
    throw new FriendlyAIError("Couldn't reach the AI. Check the internet connection and try again.");
  }

  if (response.stop_reason === "refusal") {
    throw new FriendlyAIError("The AI couldn't make notes from these photos. Try different photos.");
  }

  const markdown = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (!markdown) throw new FriendlyAIError("The AI returned an empty note. Try again.");

  return { markdown, title: parseTitle(markdown) };
}
