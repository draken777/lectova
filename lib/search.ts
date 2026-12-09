// Helpers for searching your own notes (topic + note text). The database query lives in app/search.

export const SEARCH_MIN = 2;
export const SEARCH_MAX = 100;

/** Trims and limits what the student typed. Returns "" when it's too short to search. */
export function cleanQuery(raw: unknown): string {
  const q = (typeof raw === "string" ? raw : "").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX);
  return q.length >= SEARCH_MIN ? q : "";
}

/** Makes typed text safe inside a Postgres ILIKE pattern, so %, _ and \ (common in formulas) match literally. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export type Segment = { text: string; hit: boolean };

/** Splits text into plain and matching parts (case-insensitive) so the UI can highlight the matches. */
export function highlight(text: string, q: string): Segment[] {
  if (!q) return [{ text, hit: false }];
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out.length ? out : [{ text, hit: false }];
}

/** Note markdown as one readable line: no heading/list/bold/code markers. Formulas keep their LaTeX so they can be found. */
export function plainText(md: string | null): string {
  return (md ?? "")
    .replace(/```[^\n]*/g, " ")
    .replace(/^\s{0,3}(#{1,6}|[-*+]|\d+\.|>)\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A short piece of the note around the first match, e.g. "…the derivative of $x^2$ is $2x$…". Null if the text has no match. */
export function snippet(md: string | null, q: string, before = 45, after = 90): string | null {
  const text = plainText(md);
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu");
  const m = re.exec(text);
  if (!m) return null;
  let start = Math.max(0, m.index - before);
  let end = Math.min(text.length, m.index + m[0].length + after);
  // Don't cut words in half.
  if (start > 0) {
    const space = text.indexOf(" ", start);
    if (space !== -1 && space < m.index) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    if (space > m.index + m[0].length) end = space;
  }
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}
