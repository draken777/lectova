import { describe, expect, it } from "vitest";
import { cleanQuery, highlight, likePattern, snippet } from "./search";

describe("search helpers", () => {
  it("cleans the query", () => {
    expect(cleanQuery("  chain   rule ")).toBe("chain rule");
    expect(cleanQuery("x")).toBe("");
    expect(cleanQuery(undefined)).toBe("");
    expect(cleanQuery(["a", "b"])).toBe("");
  });

  it("escapes LIKE wildcards and backslashes", () => {
    expect(likePattern("\\frac")).toBe("%\\\\frac%");
    expect(likePattern("50%_off")).toBe("%50\\%\\_off%");
  });

  it("highlights matches case-insensitively, in every language", () => {
    expect(highlight("Ohm's law: V = IR", "v = ir")).toEqual([
      { text: "Ohm's law: ", hit: false },
      { text: "V = IR", hit: true },
    ]);
    expect(highlight("Закон Ома", "ома").map((s) => s.hit)).toEqual([false, true]);
    expect(highlight("Törəmə qaydası", "TÖRƏMƏ")[0]).toEqual({ text: "Törəmə", hit: true });
    expect(highlight("a.b", ".")).toEqual([
      { text: "a", hit: false },
      { text: ".", hit: true },
      { text: "b", hit: false },
    ]);
  });

  it("cuts a snippet around the match", () => {
    const md = "# Derivatives\n\n## Summary\n- The **power rule** says $\\frac{d}{dx}x^n = nx^{n-1}$ for every n.\n";
    expect(snippet(md, "\\frac")).toBe("Derivatives Summary The power rule says $\\frac{d}{dx}x^n = nx^{n-1}$ for every n.");
    const long = "word ".repeat(40) + "target " + "word ".repeat(40);
    const s = snippet(long, "TARGET")!;
    expect(s.startsWith("…")).toBe(true);
    expect(s.endsWith("…")).toBe(true);
    expect(s).toContain("target");
    expect(snippet(md, "nothing here")).toBeNull();
  });
});
