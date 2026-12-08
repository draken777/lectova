/** First real sentence of a markdown note (no headings, formulas or code), for list previews and link previews. */
export function previewText(md: string | null, max = 180): string {
  let inCode = false;
  for (const raw of (md ?? "").split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line || line.startsWith("#") || line.startsWith("$$") || line.startsWith("|") || line === "---") continue;
    const text = line
      .replace(/^([-*+]|\d+\.)\s+/, "") // list markers
      .replace(/^>\s*/, "")
      .replace(/[*_`\\]/g, "")
      .replace(/\$([^$]*)\$/g, "$1") // inline math → its text
      .trim();
    if (text) return text.slice(0, max);
  }
  return "";
}
