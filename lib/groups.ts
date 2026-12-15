// Group join codes: 4 letters, e.g. KWTR. Typed codes are cleaned up before checking.

/** "kw tr" → "KWTR". Keeps letters only, at most 4. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
}

export function isValidCode(code: string): boolean {
  return /^[A-Z]{4}$/.test(code);
}
