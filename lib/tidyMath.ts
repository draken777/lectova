// Small clean-ups on AI markdown so formulas render well on a phone.
// 1. A `$$…$$` written inside a line becomes a real display block on its own lines.
// 2. Two or more inline formulas in a row ("$a$ $b$") are derivation steps:
//    each goes on its own line as a display block.
// 3. A long inline equation (would wrap badly on a phone) becomes a display block.
// Code blocks and inline code are left untouched.

const LONG_EQUATION = 45; // characters of LaTeX; longer equations get their own line

const INLINE_MATH = /(?<![\\$])\$(?!\$)([^$\n]+?)(?<![\\$])\$(?!\$)/g;

/**
 * Splits a long equation chain onto several lines so it fits a phone screen:
 * "a = b = c" → aligned lines; "x ⇒ y ⇒ z" → one step per line.
 * Only splits at the top level (never inside {…}).
 */
export function splitChain(tex: string): string {
  const t = tex.trim();
  if (t.length < LONG_EQUATION || t.includes("\\begin")) return t;

  const implies = /^(\\Rightarrow|⇒|\\implies)/;
  const parts: { op: string; text: string }[] = [{ op: "", text: "" }];
  const hasImplies = (() => {
    let depth = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === "{") depth++;
      else if (t[i] === "}") depth--;
      else if (depth === 0 && implies.test(t.slice(i))) return true;
    }
    return false;
  })();

  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\" && !implies.test(t.slice(i))) {
      // copy a whole command like \frac or \{ so we never split inside it
      const cmd = t.slice(i).match(/^\\([A-Za-z]+|.)/)![0];
      parts[parts.length - 1].text += cmd;
      i += cmd.length - 1;
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0) {
      const imp = t.slice(i).match(implies);
      if (hasImplies && imp) {
        parts.push({ op: "\\Rightarrow", text: "" });
        i += imp[0].length - 1;
        continue;
      }
      if (!hasImplies && ch === "=" && parts[parts.length - 1].text.trim() !== "") {
        parts.push({ op: "=", text: "" });
        continue;
      }
    }
    parts[parts.length - 1].text += ch;
  }
  if (parts.length < 3 && !hasImplies) return t; // "a = b" is fine on one line
  if (parts.length < 2) return t;

  if (hasImplies) {
    return `\\begin{gathered}${parts.map((p) => `${p.op ? `${p.op} ` : ""}${p.text.trim()}`).join(" \\\\ ")}\\end{gathered}`;
  }
  const [first, ...rest] = parts;
  return `\\begin{aligned}${first.text.trim()} ${rest.map((p) => `&= ${p.text.trim()}`).join(" \\\\ ")}\\end{aligned}`;
}

function block(tex: string) {
  return `\n\n$$\n${splitChain(tex)}\n$$\n\n`;
}

function tidyText(text: string): string {
  // 1. one-line $$…$$ → own block
  let out = text.replace(/\$\$([^$]+?)\$\$/g, (_m, tex: string) => block(tex));

  // 2. runs of 2+ inline formulas separated only by spaces
  out = out
    .split("\n")
    .map((line) => {
      const matches = [...line.matchAll(INLINE_MATH)];
      if (matches.length === 0) return line;
      let result = "";
      let cursor = 0;
      let i = 0;
      while (i < matches.length) {
        let j = i;
        while (
          j + 1 < matches.length &&
          /^\s*$/.test(line.slice(matches[j].index! + matches[j][0].length, matches[j + 1].index!))
        ) {
          j++;
        }
        const long = j === i && matches[i][1].length >= LONG_EQUATION && matches[i][1].includes("=");
        if (j > i || long) {
          result += line.slice(cursor, matches[i].index!).trimEnd();
          for (let k = i; k <= j; k++) result += block(matches[k][1]);
          cursor = matches[j].index! + matches[j][0].length;
        }
        i = j + 1;
      }
      if (cursor === 0) return line; // nothing changed
      result += line.slice(cursor).trimStart();
      return result;
    })
    .join("\n");

  return out.replace(/\n{3,}/g, "\n\n");
}

export function tidyMath(markdown: string): string {
  // Split out fenced code blocks and inline code so we never touch them.
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  return parts.map((part, i) => (i % 2 === 1 ? part : tidyText(part))).join("");
}
