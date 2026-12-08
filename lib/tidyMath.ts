// Small clean-ups on AI markdown so formulas render well on a phone.
// 1. A `$$…$$` written inside a line becomes a real display block on its own lines.
// 2. Two or more inline formulas in a row ("$a$ $b$") are derivation steps:
//    each goes on its own line as a display block.
// 3. A long inline equation (would wrap badly on a phone) becomes a display block.
// 4. Display equations too wide for a phone are split into one step per line.
// Blocks keep the indentation of the list item they are in (so numbered lists
// don't break) and bold labels around them are closed and reopened correctly.
// Code blocks and inline code are never touched.

/** Roughly how wide a phone screen is for display math, in em. */
export const PHONE_WIDTH_EM = 16;
/** Inline equations wider than this (in em) get their own line. */
const LONG_INLINE_EM = 11;

const RELATION_CMDS = new Set([
  "le", "leq", "ge", "geq", "neq", "ne", "approx", "equiv", "to", "Rightarrow", "implies", "iff",
  "Leftrightarrow", "rightarrow", "sim", "propto", "lt", "gt",
]);
const RELATION_CHARS = new Set(["=", "<", ">", "≤", "≥", "≠", "≈", "⇒", "→", "⟹", "⇔", "≡"]);
const IMPLIES = new Set(["Rightarrow", "implies", "⇒", "⟹"]);

/** Reads one {…} group starting at i (t[i] === "{"). Returns [content, nextIndex]. */
function readGroup(t: string, i: number): [string, number] {
  let depth = 0;
  for (let j = i; j < t.length; j++) {
    if (t[j] === "\\") {
      j++;
      continue;
    }
    if (t[j] === "{") depth++;
    else if (t[j] === "}") {
      depth--;
      if (depth === 0) return [t.slice(i + 1, j), j + 1];
    }
  }
  return [t.slice(i + 1), t.length];
}

/** Reads one argument: a {group}, a \command or a single char. */
function readArg(t: string, i: number): [string, number] {
  while (t[i] === " ") i++;
  if (t[i] === "{") return readGroup(t, i);
  if (t[i] === "\\") {
    const m = t.slice(i).match(/^\\([A-Za-z]+|.)/);
    if (m) return [m[0], i + m[0].length];
  }
  return [t[i] ?? "", i + 1];
}

/** Estimated rendered width of LaTeX in em (good enough to decide on splitting). */
export function estimateWidth(t: string): number {
  let w = 0;
  let i = 0;
  while (i < t.length) {
    const ch = t[i];
    if (ch === "\\") {
      const m = t.slice(i).match(/^\\([A-Za-z]+|.)/);
      const name = m ? m[1] : "";
      i += m ? m[0].length : 1;
      if (name === "frac" || name === "dfrac" || name === "tfrac") {
        const [a, i1] = readArg(t, i);
        const [b, i2] = readArg(t, i1);
        w += Math.max(estimateWidth(a), estimateWidth(b)) + 0.3;
        i = i2;
      } else if (name === "sqrt") {
        const [a, i1] = readArg(t, i);
        w += estimateWidth(a) + 1;
        i = i1;
      } else if (name === "text" || name === "mathrm" || name === "operatorname") {
        const [a, i1] = readArg(t, i);
        w += a.length * 0.5;
        i = i1;
      } else if (RELATION_CMDS.has(name)) w += 1.6;
      else if (["sum", "int", "prod", "oint"].includes(name)) w += 1.3;
      else if (["lim", "sin", "cos", "tan", "log", "ln", "exp", "max", "min"].includes(name)) w += name.length * 0.5;
      else if ([",", ";", "!", " ", "left", "right", "big", "Big", "bigg", "Bigg", "displaystyle"].includes(name)) w += 0.15;
      else if (name === "quad") w += 1;
      else if (name === "qquad") w += 2;
      else w += 0.6; // greek letters, \cdot, \infty, …
    } else if (ch === "^" || ch === "_") {
      const [a, i1] = readArg(t, i + 1);
      w += estimateWidth(a) * 0.7;
      i = i1;
    } else if (ch === "{") {
      const [a, i1] = readGroup(t, i);
      w += estimateWidth(a);
      i = i1;
    } else if (ch === "}" || ch === " " || ch === "&") {
      i++;
    } else {
      w += RELATION_CHARS.has(ch) ? 1.6 : "+−-·⋅×".includes(ch) ? 1.2 : 0.6;
      i++;
    }
  }
  return w;
}

type Piece = { rel: string; text: string };

/** Cuts an equation at top-level relations (never inside {…}). */
function splitAtRelations(t: string): Piece[] {
  const pieces: Piece[] = [{ rel: "", text: "" }];
  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\") {
      const m = t.slice(i).match(/^\\([A-Za-z]+|.)/)!;
      if (depth === 0 && RELATION_CMDS.has(m[1]) && pieces[pieces.length - 1].text.trim()) {
        pieces.push({ rel: m[0], text: "" });
      } else {
        pieces[pieces.length - 1].text += m[0];
      }
      i += m[0].length - 1;
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0 && RELATION_CHARS.has(ch) && pieces[pieces.length - 1].text.trim()) {
      pieces.push({ rel: ch, text: "" });
      continue;
    }
    pieces[pieces.length - 1].text += ch;
  }
  return pieces;
}

const isImplies = (rel: string) => IMPLIES.has(rel.replace(/^\\/, ""));

/**
 * Splits an equation that is too wide for a phone into one step per line.
 * "a = b ≤ c = d" → aligned on the relations; "x ⇒ y ⇒ z" → one step per line.
 */
export function splitChain(tex: string): string {
  const t = tex.trim();
  if (t.includes("\\begin") || t.includes("\\\\") || estimateWidth(t) <= PHONE_WIDTH_EM) return t;
  const pieces = splitAtRelations(t);
  if (pieces.length < 2) return t;

  if (pieces.some((p) => isImplies(p.rel))) {
    // One line per "⇒" step; each step keeps its own = / ≤ inside.
    const steps: string[] = [""];
    for (const p of pieces) {
      if (isImplies(p.rel)) steps.push(`\\Rightarrow ${p.text.trim()}`);
      else steps[steps.length - 1] += `${p.rel}${p.text}`;
    }
    return `\\begin{gathered}${steps.map((s) => s.trim()).join(" \\\\ ")}\\end{gathered}`;
  }
  const [first, ...rest] = pieces;
  return `\\begin{aligned}${first.text.trim()} ${rest.map((p) => `&${p.rel} ${p.text.trim()}`).join(" \\\\ ")}\\end{aligned}`;
}

// ---------------------------------------------------------------------------

const MATH_TOKEN = /\$\$([^$]+?)\$\$|(?<![\\$])\$(?!\$)([^$\n]+?)(?<![\\$])\$(?!\$)/g;
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])(\s+)/;

/** Indentation that keeps a block inside the list item this line belongs to. */
function blockIndent(line: string): string {
  const m = line.match(LIST_ITEM);
  if (m) return " ".repeat(m[0].length);
  return line.match(/^\s*/)![0];
}

function displayBlock(tex: string, indent: string) {
  return ["", `${indent}$$`, `${indent}${splitChain(tex)}`, `${indent}$$`, ""].join("\n");
}

function tidyLine(line: string): string {
  const tokens = [...line.matchAll(MATH_TOKEN)].map((m) => ({
    start: m.index!,
    end: m.index! + m[0].length,
    display: m[1] !== undefined,
    tex: (m[1] ?? m[2]).trim(),
  }));
  if (tokens.length === 0) return line;

  // Decide which tokens become display blocks.
  const makeBlock = tokens.map((tk) => tk.display);
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].display) continue;
    const gapBefore = i > 0 && /^\s*$/.test(line.slice(tokens[i - 1].end, tokens[i].start));
    const gapAfter = i + 1 < tokens.length && /^\s*$/.test(line.slice(tokens[i].end, tokens[i + 1].start));
    const longEq = /[=≤≥<>⇒]|\\(le|ge|Rightarrow)/.test(tokens[i].tex) && estimateWidth(tokens[i].tex) > LONG_INLINE_EM;
    if (gapBefore || gapAfter || longEq) makeBlock[i] = true;
  }
  if (!makeBlock.some(Boolean)) return line;

  // A lone "." or "," right after a block formula goes inside it, so it doesn't sit on its own line.
  for (let i = 0; i < tokens.length; i++) {
    if (!makeBlock[i]) continue;
    const next = i + 1 < tokens.length ? tokens[i + 1].start : line.length;
    const punct = line.slice(tokens[i].end, next).match(/^\s*([.,;:])(?=\s|$)/);
    if (punct) {
      tokens[i].tex += punct[1];
      tokens[i].end += punct[0].length;
    }
  }

  const indent = blockIndent(line);
  let out = "";
  let cursor = 0;
  let boldOpen = false;
  let reopenBold = false;
  for (let i = 0; i < tokens.length; i++) {
    if (!makeBlock[i]) continue;
    let before = line.slice(cursor, tokens[i].start);
    if (reopenBold) {
      before = before.trimStart().startsWith("**") ? before.trimStart().slice(2) : `**${before.trimStart()}`;
      reopenBold = false;
    }
    if (((before.match(/\*\*/g) ?? []).length + (boldOpen ? 1 : 0)) % 2 === 1) {
      before = `${before.trimEnd()}**`; // close the bold label before the formula
      reopenBold = true;
    }
    boldOpen = false;
    const text = cursor === 0 ? before.trimEnd() : before.trim() ? `${indent}${before.trim()}` : "";
    out += text + "\n" + displayBlock(tokens[i].tex, indent) + "\n";
    cursor = tokens[i].end;
  }
  let after = line.slice(cursor).trim();
  if (reopenBold) after = after.startsWith("**") ? after.slice(2).trim() : after ? `**${after}` : "";
  if (after) out += `${indent}${after}`;
  return out;
}

function tidyText(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    // Multi-line display block: $$ on its own line … $$ → split if too wide.
    if (lines[i].trim() === "$$") {
      const end = lines.findIndex((l, j) => j > i && l.trim() === "$$");
      if (end !== -1) {
        const indent = lines[i].match(/^\s*/)![0];
        const tex = lines.slice(i + 1, end).join(" ").trim();
        out.push(`${indent}$$`, `${indent}${splitChain(tex)}`, `${indent}$$`);
        i = end;
        continue;
      }
    }
    out.push(tidyLine(lines[i]));
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function tidyMath(markdown: string): string {
  // Hide code (fenced and inline) and escaped dollars behind placeholders.
  const saved: string[] = [];
  const hide = (s: string) => `\u0000${saved.push(s) - 1}\u0000`;
  const hidden = markdown.replace(/```[\s\S]*?```|`[^`\n]*`|\\\$/g, hide);
  const tidied = tidyText(hidden);
  return tidied.replace(/\u0000(\d+)\u0000/g, (_m, n: string) => saved[Number(n)]);
}
