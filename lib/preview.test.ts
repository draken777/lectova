import { describe, expect, it } from "vitest";
import { previewText } from "./preview";

describe("previewText", () => {
  it("skips headings, formulas and code", () => {
    const md = "# Title\n\n## Summary\n$$E=mc^2$$\n```py\nx = 1\n```\n- **Recursion** calls itself on $n-1$\n";
    expect(previewText(md)).toBe("Recursion calls itself on n-1");
  });
  it("handles empty notes", () => {
    expect(previewText(null)).toBe("");
    expect(previewText("# Only a title")).toBe("");
  });
});
