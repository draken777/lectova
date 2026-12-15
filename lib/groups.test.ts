import { describe, expect, it } from "vitest";
import { isValidCode, normalizeCode } from "./groups";

describe("group codes", () => {
  it("cleans up what people type", () => {
    expect(normalizeCode("kwtr")).toBe("KWTR");
    expect(normalizeCode(" k-w t r ")).toBe("KWTR");
    expect(normalizeCode("ABCDE")).toBe("ABCD");
    expect(normalizeCode("ab1")).toBe("AB");
  });
  it("accepts only 4 letters", () => {
    expect(isValidCode("KWTR")).toBe(true);
    expect(isValidCode("KWT")).toBe(false);
    expect(isValidCode("KW1R")).toBe(false);
  });
});
